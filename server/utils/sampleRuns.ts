import type { AgentProgress, EmailJob, EmailLine, Lead, Member, Review, Run, StepId, StepProgress, StepResults } from '#shared/contract'
import { STEPS } from '#shared/contract'
import type { LeadRecord } from '../data/sample'
import { AGENTS, storyFor } from '../data/stories'

/** How long each step takes in the sample. The real engine takes about 12 minutes in all. */
export const STEP_MS = 3600
const LAST = STEPS.length

export interface Progress { done: number, into: number, state: Run['state'], seconds: number }

/** Works out where a run has got to from the clock alone, so nothing needs to tick in the background. */
export function progressOf(lead: LeadRecord, now: number): Progress {
  const stopsAt = lead.score < lead.input.passMark ? 2 : LAST
  if (lead.seconds) return { done: Math.min(lead.seconds.length, LAST), into: 0, state: lead.seconds.length < LAST ? 'stopped' : 'finished', seconds: lead.seconds.reduce((a, b) => a + b, 0) }
  if (lead.startedAt === null) return { done: lead.head, into: 0, state: 'running', seconds: lead.head * STEP_MS / 1000 }
  const elapsed = Math.max(0, now - lead.startedAt) + lead.head * STEP_MS
  const steps = Math.floor(elapsed / STEP_MS)
  const ended = steps >= stopsAt
  return {
    done: Math.min(steps, stopsAt),
    into: ended ? 0 : (elapsed % STEP_MS) / STEP_MS,
    state: !ended ? 'running' : stopsAt < LAST ? 'stopped' : 'finished',
    seconds: Math.round(Math.min(elapsed, stopsAt * STEP_MS) / 1000),
  }
}

const leading = (r: StepResults['rank']) => r.items.find(i => i.painId === r.leadPainId)?.priority ?? 0

const RESULT: { [K in StepId]: (r: StepResults[K]) => { result: string, finding: string } } = {
  research: r => ({ result: `${r.signals.length} signals`, finding: r.headline }),
  qualify: r => ({ result: `${r.total} of 100`, finding: `Scored ${r.total} of 100` }),
  pains: r => ({ result: `${r.items.length} found`, finding: `${r.items.length} pains, ${r.items.filter(p => p.evidence === 'observed').length} seen in a source` }),
  rank: r => ({ result: `Lead pain ${leading(r)}`, finding: `The pain to lead with scored ${leading(r)}` }),
  match: r => ({ result: r.best.name, finding: `Offer ${r.best.name}` }),
  write: r => ({ result: `${r.drafts.length} drafts`, finding: `Draft ${r.drafts.find(d => d.kept)?.number} kept` }),
  check: (r) => {
    const checks = r.drafts.at(-1)!.checks
    const passed = checks.filter(c => c.passed).length
    return { result: `${passed} of ${checks.length} passed`, finding: passed === checks.length ? `Passed all ${checks.length} checks` : `Missed ${checks.length - passed} of ${checks.length} checks` }
  },
}

/** The agents of one step, `into` of the way through it. */
function crewOf(step: StepId, into: number): AgentProgress[] {
  const crew = AGENTS[step]
  const at = Math.floor(into * crew.length)
  return crew.map(([role, activity], n) => ({ role, activity, state: n < at ? 'done' : n === at ? 'working' : 'waiting' }))
}

/** Where a check or a rewrite has got to. Null once it's done. */
export function jobOf(lead: LeadRecord, now: number): EmailJob | null {
  if (!lead.job) return null
  const { kind, startedAt } = lead.job
  const steps = kind === 'check' ? ['check'] as const : ['write', 'check'] as const
  const elapsed = Math.max(0, now - startedAt)
  const step = steps[Math.floor(elapsed / STEP_MS)]
  return step ? { kind, state: 'running', step, draft: 1, agents: crewOf(step, (elapsed % STEP_MS) / STEP_MS), seconds: Math.round(elapsed / 1000) } : null
}

/** The story for a lead, including any rewrites someone asked for. */
export function storyOf(lead: LeadRecord) {
  const story = storyFor(lead.input, lead.score, lead.offer)
  const { rank, match, write, check } = story.results
  const chosen = match.others.find(s => s.name === lead.choice)
  if (chosen) {
    const before = match.best
    const pain = rank.items.find(i => i.services.includes(chosen.name))?.painId ?? match.painId
    Object.assign(match, { best: chosen, others: [before, ...match.others.filter(s => s !== chosen)], painId: pain, note: `Someone here chose this service in place of ${before.name}.` })
    rank.leadPainId = pain
    for (const line of story.email.lines) line.text = line.text.replaceAll(before.name, chosen.name)
  }
  for (const note of lead.rewrites) {
    for (const draft of write.drafts) draft.kept = false
    const number = write.drafts.length + 1
    write.drafts.push({ number, subject: story.email.subject, opening: story.email.lines[0]!.text, kept: true, note: `You asked for: ${note}` })
    check.drafts.push({ number, checks: structuredClone(check.drafts.at(-1)!.checks) })
  }
  if (lead.checks === 'failed') {
    const last = check.drafts.at(-1)!
    last.checks = last.checks.map(c => c.id === 'specific' ? { ...c, score: 5, passed: false } : c)
  }
  return story
}

/** The company a website belongs to. The API works this out in Postgres, with a few more rules. */
export const companyOf = (website: string) => new URL(website).hostname.replace(/^www\./, '')

export function toLead(lead: LeadRecord, teamId: string | null, now: number): Lead {
  const { done, state } = progressOf(lead, now)
  const status = lead.sentAt ? 'sent' : state === 'running' ? 'running' : state === 'stopped' ? 'not-a-fit' : lead.checks === 'passed' ? 'ready' : 'needs-edits'
  const confirms = status === 'ready' ? storyOf(lead).results.research.conflicts.length : 0
  return {
    id: lead.id, company: lead.input.company, contact: lead.input.contactName,
    score: done >= 2 ? lead.score : null, offer: done >= 5 ? lead.choice ?? lead.offer : null, stepsDone: done, status,
    note: jobOf(lead, now) ? { check: 'Being checked', rewrite: 'Being rewritten', service: 'Being rewritten' }[lead.job!.kind] : { 'sent': 'Sent', 'running': `${LAST - done} steps to go`, 'not-a-fit': `Under your ${lead.input.passMark}`, 'needs-edits': lead.checks === 'stale' ? 'Edited, check again' : 'Didn’t pass', 'ready': confirms ? `${confirms} to confirm` : 'All clear' }[status],
    ownerId: lead.ownerId, teamId: done >= 5 ? teamId : null,
    companyKey: companyOf(lead.input.website), runs: (lead.past?.length ?? 0) + 1,
  }
}

export function toRun(lead: LeadRecord, teamId: string | null, now: number): Run {
  const { done, into, state, seconds } = progressOf(lead, now)
  const all = storyOf(lead).results
  const steps = STEPS.map(({ id }, i): StepProgress => {
    const stepState = i < done ? 'done' : i === done && state === 'running' ? 'working' : 'waiting'
    return {
      id, state: stepState,
      agents: stepState === 'working' ? crewOf(id, into) : AGENTS[id].map(([role, activity]) => ({ role, activity, state: stepState })),
      ...(i < done ? RESULT[id](all[id] as never) : { result: null, finding: null }),
      seconds: i < done ? lead.seconds?.[i] ?? Math.round(STEP_MS / 1000) : null,
      reused: i < (lead.reused ?? 0),
    }
  })
  const { passMark, ...details } = lead.input
  return {
    id: `${lead.id}-${lead.past?.length ?? 0}`,
    lead: toLead(lead, teamId, now), details,
    contact: { name: lead.input.contactName, title: lead.input.contactTitle, email: lead.input.contactEmail },
    state, problem: null, passMark, seconds, steps, sample: true,
    startingPoints: state === 'running' ? [] : STEPS.slice(0, done + 1).map(({ id }, i) => ({ step: id, foundAt: null, score: i >= 2 ? lead.score : null })),
    // Only what the finished steps have produced.
    results: Object.fromEntries(STEPS.slice(0, done).map(({ id }) => [id, all[id]])),
  }
}

export function toReview(lead: LeadRecord, sender: Member, workspaceName: string, now: number): Review {
  const { results, email } = storyOf(lead)
  const lines = email.lines.flatMap((line, i): EmailLine | [] => {
    const id = `line-${i + 1}`
    const edited = lead.edits[id]
    if (edited === null) return []
    return edited === undefined
      ? { ...line, id }
      : { id, paragraph: line.paragraph, text: edited, trail: [{ kind: 'yours', text: lead.checks === 'passed' ? 'You rewrote this line, and it passed its checks.' : 'You rewrote this line. Check it again before it goes.' }] }
  })
  const { number: draft, checks: latest } = results.check.drafts.at(-1)!
  const checks = lead.checks === 'stale' ? [] : latest
  return {
    leadId: lead.id, company: lead.input.company,
    to: { name: lead.input.contactName, email: lead.input.contactEmail },
    subject: lead.subject ?? email.subject, greeting: `Hi ${lead.input.contactName.replace(/^dr\s+/i, '').split(' ')[0]},`,
    lines, signOff: [sender.name, workspaceName],
    confirmations: results.research.conflicts.map((c, i) => ({ id: `conflict-${i + 1}`, title: `${lead.input.contactName} is the right person`, detail: c.title })),
    checks: lead.checks, failedChecks: checks.filter(c => !c.passed && !c.note).map(c => c.name),
    passedChecks: checks.filter(c => c.passed).length, totalChecks: checks.length, leftOutChecks: checks.filter(c => c.note).map(c => c.name),
    draft: checks.length ? draft : null,
    judged: checks.map(c => ({ ...c, why: c.passed ? 'The checker found nothing wrong here.' : 'This could have been sent to almost any company like theirs.', overruled: false, feedback: lead.feedback?.[`${draft}/${c.id}/${sender.id}`] ?? null })),
    job: jobOf(lead, now), problem: null,
    sentAt: lead.sentAt, sample: true,
  }
}
