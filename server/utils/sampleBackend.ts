import { setTimeout } from 'node:timers/promises'
import type { Lead, LeadDetails, Member, Review, Run, RunSummary, TeamInput, WaitingItem } from '#shared/contract'
import { COLORS, samePerson, STEPS } from '#shared/contract'
import type { LeadRecord } from '../data/sample'
import { createSampleData } from '../data/sample'
import type { Backend } from './backend'
import { RuleError } from './backend'
import { companyOf, jobOf, progressOf, storyOf, toLead, toReview, toRun } from './sampleRuns'

const LOOK_MS = 200

/** Keeps everything in memory, so a restart puts the sample back. */
export function createSampleBackend(data = createSampleData(), clock = Date.now): Backend {
  const findTeam = (id: string) => {
    const team = data.teams.find(t => t.id === id)
    if (!team) throw new RuleError('That team no longer exists.', 404)
    return team
  }
  const checkTeam = (input: TeamInput, ownId?: string) => {
    const name = input.name.toLowerCase()
    if (data.teams.some(t => t.id !== ownId && t.name.toLowerCase() === name)) throw new RuleError('Another team already has that name.')
    if (input.memberIds.some(id => !data.members.some(m => m.id === id))) throw new RuleError('One of those people isn’t in the workspace.', 422)
    if (input.serviceIds.some(id => !data.services.some(s => s.id === id))) throw new RuleError('One of those services isn’t in the catalogue.', 422)
  }
  const newMember = (email: string, name: string, role: Member['role']): Member => {
    const member: Member = { id: crypto.randomUUID(), name, email, role, color: COLORS[data.members.length % COLORS.length]!, online: true, note: 'Just joined', week: [0, 0, 0, 0, 0] }
    data.members.push(member)
    return member
  }
  const findLead = (id: string) => {
    const lead = data.leads.find(l => l.id === id)
    if (!lead) throw new RuleError('That lead no longer exists.', 404)
    return settle(lead)
  }
  /** A check or a rewrite whose time is up takes effect the next time anyone looks. */
  const settle = (lead: LeadRecord) => {
    if (!lead.job || jobOf(lead, clock())) return lead
    const { kind, note } = lead.job
    return Object.assign(lead, { job: null, checks: 'passed' }, kind !== 'check' && { rewrites: [...lead.rewrites, kind === 'service' ? `Lead with ${note}` : note], edits: {}, subject: undefined }, kind === 'service' && { choice: note })
  }
  /** A lead goes to the first team that sells the service it was matched with. */
  const teamFor = (lead: LeadRecord) => {
    const service = data.services.find(s => s.name === (lead.choice ?? lead.offer))?.id
    return data.teams.find(t => service && t.serviceIds.includes(service))?.id ?? null
  }
  const view = (lead: LeadRecord) => toLead(settle(lead), teamFor(lead), clock())
  const atCompany = (website: string) => data.leads.filter(l => companyOf(l.input.website) === companyOf(website))
  const checkRepeat = (who: LeadDetails, own?: LeadRecord) => {
    if (atCompany(who.website).some(l => l !== own && samePerson(l.input.contactName, who.contactName))) throw new RuleError(`You already have ${who.contactName} at ${who.company}. Open that lead to change it or run it again.`)
  }
  const summaryOf = (run: Run, startedAt: string): RunSummary => ({ id: run.id, state: run.state, startedAt, seconds: run.seconds, contact: run.contact.name, email: run.contact.email, passMark: run.passMark, start: STEPS[run.steps.filter(s => s.reused).length]?.id ?? 'research', score: run.lead.score, offer: run.lead.offer })
  const reviewOf = (lead: LeadRecord, reader: Member) => toReview(lead, reader, data.workspace.name, clock())
  const finishedLead = (id: string) => {
    const lead = findLead(id)
    if (progressOf(lead, clock()).state !== 'finished') throw new RuleError('The run hasn’t finished yet.')
    return lead
  }
  const unsentLead = (id: string) => {
    const lead = finishedLead(id)
    if (lead.sentAt) throw new RuleError('This email has already been sent.')
    if (lead.job) throw new RuleError('The agents are still working on this lead. Wait for them to finish.')
    return lead
  }
  /** The sample works itself out from the clock, so it has to be looked at to change. */
  async function* follow<T extends { seconds: number } | { job: object | null }>(look: () => Promise<T>, going: (now: T) => boolean, signal: AbortSignal): AsyncGenerator<T> {
    let sent = ''
    while (!signal.aborted) {
      const item = await look()
      const now = JSON.stringify(item, (key, value) => key === 'seconds' ? 0 : value)
      if (now !== sent) yield item
      if (!going(item)) return
      sent = now
      await setTimeout(LOOK_MS, undefined, { signal }).catch(() => {})
    }
  }
  const waitingFor = (lead: Lead): WaitingItem => ({
    leadId: lead.id,
    title: `${lead.status === 'needs-edits' ? 'Fix' : 'Review'} the email to ${lead.contact}`,
    company: lead.company,
    when: { lumeva: '8 min ago', orchid: '1 hour ago', kestrel: 'Yesterday', marlow: 'Yesterday' }[lead.id] ?? 'Just now',
    kind: lead.status === 'needs-edits' ? 'failed' : lead.note.includes('confirm') ? 'confirm' : 'clear',
    reason: lead.status === 'needs-edits' ? 'Didn’t pass' : lead.note,
  })

  return {
    async me(id) {
      const member = data.members.find(m => m.id === id)
      if (!member) return null
      return { member, workspace: data.workspace, teams: data.teams.filter(t => t.memberIds.includes(id)), mailbox: data.mailboxes[id] ?? null }
    },
    async memberByEmail(email) {
      return data.members.find(m => m.email === email) ?? null
    },
    async acceptInvite(email, name) {
      const invite = data.invites.find(i => i.email === email)
      if (!invite) return null
      data.invites = data.invites.filter(i => i !== invite)
      return newMember(email, name, invite.role)
    },
    async addMember(email, name) {
      return newMember(email, name, 'viewer')
    },

    async dashboard(teamId) {
      const leads = data.leads.map(view)
      const waiting = leads.filter(l => l.teamId === teamId && ['ready', 'needs-edits'].includes(l.status))
      // The month's totals, plus whatever has happened since the sample began.
      const added = data.leads.filter(l => l.isNew).map(view)
      const extra = (test: (l: Lead) => boolean) => added.filter(test).length
      const sent = 29 + leads.filter(l => l.status === 'sent').length
      return {
        stats: { researched: 48 + added.length, running: leads.filter(l => l.status === 'running').length, waiting: waiting.length, sent, averageMinutes: 12 },
        funnel: [
          { name: 'Researched', count: 48 + added.length, note: 'Every lead you’ve started this month.' },
          { name: 'Qualified', count: 35 + extra(l => l.stepsDone >= 2 && l.status !== 'not-a-fit'), note: 'The rest weren’t a fit, or haven’t been scored yet.' },
          { name: 'Passed checks', count: 33 + extra(l => ['ready', 'sent'].includes(l.status)), note: 'The rest are still running, or need your edits.' },
          { name: 'Sent', count: sent, note: 'The rest passed and are waiting for a go-ahead.' },
        ],
        qualified: { count: 35 + extra(l => l.stepsDone >= 2 && l.status !== 'not-a-fit'), scored: 47 + extra(l => l.score !== null) },
        offers: [
          { name: 'Partner Finder™', count: 11 },
          { name: 'Google My Name™', count: 8 },
          { name: 'Revenue Engine™', count: 6 },
          { name: 'Growth Partner™', count: 5 },
          { name: 'Others', count: 4 },
        ],
        recent: leads.slice(0, 6),
        waiting: waiting.map(waitingFor),
      }
    },
    async leads() { return data.leads.map(view) },

    async sameCompany(website) { return atCompany(website).map(view) },

    async startLead(input, owner) {
      checkRepeat(input)
      const lead: LeadRecord = { id: crypto.randomUUID(), input, ownerId: owner.id, score: 72, offer: 'Partnership Accelerator™', startedAt: clock(), head: 0, seconds: null, rewrites: [], edits: {}, checks: 'passed', sentAt: null, isNew: true }
      data.leads.unshift(lead)
      return view(lead)
    },
    async run(id) {
      const lead = data.leads.find(l => l.id === id)
      if (!lead) return null
      settle(lead).startedAt ??= clock()
      return toRun(lead, teamFor(lead), clock())
    },
    async* watchRun(id, signal) {
      findLead(id)
      yield* follow(async () => (await this.run(id))!, run => run.state === 'running', signal)
    },
    async history(id) {
      const lead = findLead(id)
      const now = summaryOf(toRun(lead, teamFor(lead), clock()), new Date(lead.startedAt || clock()).toISOString())
      return [now, ...(lead.past ?? []).map(p => summaryOf(p.run, p.startedAt)).reverse()]
    },
    async earlierRun(id, runId) {
      const lead = findLead(id)
      return [toRun(lead, teamFor(lead), clock()), ...(lead.past ?? []).map(p => p.run)].find(r => r.id === runId) ?? null
    },
    async correctAddress(id, email) {
      const lead = findLead(id)
      lead.input = { ...lead.input, contactEmail: email }
      return view(lead)
    },
    async rerun(id, { passMark, start, details }) {
      const lead = findLead(id)
      const head = STEPS.findIndex(s => s.id === start)
      if (progressOf(lead, clock()).state === 'running') throw new RuleError('This run is still going.')
      if (lead.sentAt) throw new RuleError('This email has already been sent.')
      if (lead.job) throw new RuleError('The agents are still working on this lead. Wait for them to finish.')
      if (head > progressOf(lead, clock()).done) throw new RuleError('The steps before that one haven’t finished yet. Start from an earlier step.')
      if (head >= 2 && lead.score < passMark) throw new RuleError(`This lead scored ${lead.score}, under ${passMark}. Lower the pass mark, or score it again.`)
      const { passMark: _, ...now } = lead.input
      const changed = details && Object.entries(details).some(([key, value]) => key !== 'contactEmail' && now[key as keyof LeadDetails] !== value)
      if (changed && head) throw new RuleError('New details need new research. Start from Research.')
      if (details) checkRepeat(details, lead)
      const past = [...(lead.past ?? []), { run: { ...toRun(lead, teamFor(lead), clock()), startingPoints: [] }, startedAt: new Date(lead.startedAt || clock()).toISOString() }]
      const draft = start === 'check' ? {} : { rewrites: [], edits: {}, subject: undefined, ...(head < 5 && { choice: undefined }) }
      Object.assign(lead, { ...draft, past, input: { ...lead.input, ...details, passMark }, startedAt: clock(), head, reused: head, seconds: null, checks: 'passed', offer: lead.offer ?? 'Partnership Accelerator™' })
      return toRun(lead, teamFor(lead), clock())
    },

    async review(id, reader) {
      const lead = data.leads.find(l => l.id === id)
      return lead && progressOf(settle(lead), clock()).state === 'finished' ? reviewOf(lead, reader) : null
    },
    async* watchReview(id, reader, signal) {
      finishedLead(id)
      yield* follow(async () => (await this.review(id, reader)) as Review, review => !!review.job, signal)
    },
    async saveEmail(id, { subject, lines }, editor) {
      const lead = unsentLead(id)
      const current = reviewOf(lead, editor)
      if (lines.some(l => !current.lines.some(c => c.id === l.id))) throw new RuleError('This email has changed since you opened it. Reload the page to see the latest.')
      const edits = Object.fromEntries(current.lines.flatMap(({ id, text }) => {
        const wanted = lines.find(l => l.id === id)?.text ?? null
        return wanted === text ? [] : [[id, wanted]]
      }))
      if (subject === current.subject && !Object.keys(edits).length) return current
      Object.assign(lead, { subject, edits: { ...lead.edits, ...edits }, checks: 'stale' })
      return reviewOf(lead, editor)
    },
    async checkEmail(id, editor) {
      const lead = unsentLead(id)
      if (lead.checks !== 'stale') throw new RuleError('Nothing has changed since the last check.')
      lead.job = { kind: 'check', startedAt: clock(), note: '' }
      return reviewOf(lead, editor)
    },
    async rewriteEmail(id, note, editor) {
      const lead = unsentLead(id)
      lead.job = { kind: 'rewrite', startedAt: clock(), note }
      return reviewOf(lead, editor)
    },
    async leadWithService(id, name, editor) {
      const lead = unsentLead(id)
      if (!storyOf(lead).results.match.others.some(s => s.name === name)) throw new RuleError('That service isn’t one of the other matches for this lead.')
      lead.job = { kind: 'service', startedAt: clock(), note: name }
      return reviewOf(lead, editor)
    },
    async judgeCheck(id, { draft, check, agrees, reason }, reader) {
      const lead = unsentLead(id)
      const now = reviewOf(lead, reader)
      if (draft !== now.draft || !now.judged!.some(c => c.id === check)) throw new RuleError('This email has changed since you opened it. Reload the page to see the latest.')
      const { [`${draft}/${check}/${reader.id}`]: _, ...others } = lead.feedback ?? {}
      lead.feedback = agrees === null ? others : { ...others, [`${draft}/${check}/${reader.id}`]: { agrees, reason } }
      return reviewOf(lead, reader)
    },
    async sendEmail(id, confirmed, sender) {
      const lead = unsentLead(id)
      if (!data.mailboxes[sender.id]) throw new RuleError('Connect your mailbox first.')
      const review = reviewOf(lead, sender)
      if (review.checks !== 'passed') throw new RuleError('The email needs to pass its checks first.')
      if (review.confirmations.some(c => !confirmed.includes(c.id))) throw new RuleError('Confirm everything on the list first.')
      lead.sentAt = new Date(clock()).toISOString()
      return { ...review, sentAt: lead.sentAt }
    },

    async services() { return data.services },

    async members() { return data.members },
    async setRole(id, role) {
      const member = data.members.find(m => m.id === id)
      if (!member) throw new RuleError('That person is no longer here.', 404)
      if (member.role === 'owner' || role === 'owner') throw new RuleError('Every workspace needs an owner. Hand it over instead.')
      member.role = role
      return member
    },
    async invites() { return data.invites },
    async invite(input) {
      if (data.signIn.workDomainOnly && !input.email.endsWith(`@${data.workspace.domain}`)) throw new RuleError(`Only ${data.workspace.domain} addresses can join.`, 422)
      if (data.members.some(m => m.email === input.email)) throw new RuleError('They’re already in the workspace.')
      if (data.invites.some(i => i.email === input.email)) throw new RuleError('They already have an invite.')
      const invite = { ...input, id: crypto.randomUUID() }
      data.invites.push(invite)
      return invite
    },

    async teams() { return data.teams },
    async createTeam(input) {
      checkTeam(input)
      const team = { ...input, id: crypto.randomUUID() }
      data.teams.push(team)
      return team
    },
    async updateTeam(id, input) {
      const team = findTeam(id)
      checkTeam(input, id)
      return Object.assign(team, input)
    },
    async deleteTeam(id) {
      findTeam(id)
      if (data.teams.length === 1) throw new RuleError('Keep at least one team.')
      data.teams = data.teams.filter(t => t.id !== id)
    },

    async signInSettings() { return data.signIn },
    async saveSignInSettings(settings) { return (data.signIn = settings) },
    async workspace() { return data.workspace },

    async connectMailbox(id, { provider, email, tracksReplies }) {
      return (data.mailboxes[id] = { provider, email, tracksReplies })
    },
    async disconnectMailbox(id) {
      delete data.mailboxes[id]
    },
  }
}
