import { beforeEach, describe, expect, it } from 'vitest'
import { STEPS, leadInputSchema } from '../shared/contract'
import { createSampleData } from '../server/data/sample'
import type { Backend } from '../server/utils/backend'
import { createSampleBackend } from '../server/utils/sampleBackend'
import { STEP_MS } from '../server/utils/sampleRuns'

const input = leadInputSchema.parse({ company: 'Acme Tools', website: 'acme.example.com', contactName: 'Ada Obi', contactTitle: 'Director', contactEmail: 'Ada@acme.example.com', passMark: 60 })
let now: number
let data: ReturnType<typeof createSampleData>
let backend: Backend
const member = () => data.members[0]!
const mailbox = () => backend.connectMailbox('tobi', { provider: 'google', email: 'tobi@3gs.network', tracksReplies: false, tokens: null })
beforeEach(() => { now = 1_000_000; data = createSampleData(); backend = createSampleBackend(data, () => now) })

describe('starting a lead', () => {
  it('tidies the website and email, and refuses bad ones', () => {
    expect(input).toMatchObject({ website: 'https://acme.example.com', contactEmail: 'ada@acme.example.com' })
    expect(leadInputSchema.safeParse({ ...input, website: 'acme' }).success).toBe(false)
    expect(leadInputSchema.safeParse({ ...input, website: 'javascript:alert(1)' }).success).toBe(false)
    expect(leadInputSchema.safeParse({ ...input, contactEmail: 'ada' }).success).toBe(false)
  })
})

describe('a run', () => {
  it('goes through the seven steps and only shows finished work', async () => {
    const { id } = await backend.startLead(input, member())
    for (let done = 0; done < STEPS.length; done++) {
      const run = (await backend.run(id))!
      expect(run.state).toBe('running')
      expect(run.steps.map(s => s.state)).toEqual(STEPS.map((_, i) => i < done ? 'done' : i === done ? 'working' : 'waiting'))
      expect(Object.keys(run.results)).toHaveLength(done)
      expect(await backend.review(id, member())).toBeNull()
      now += STEP_MS
    }
    const run = (await backend.run(id))!
    expect(run.state).toBe('finished')
    // The score shown belongs to the pain that leads.
    const { items, leadPainId } = run.results.rank!
    expect(run.steps[3]!.result).toBe(`Lead pain ${items.find(i => i.painId === leadPainId)!.priority}`)
    expect(await backend.review(id, member())).toMatchObject({ checks: 'passed', to: { email: 'ada@acme.example.com' } })
  })
  it('stops after scoring when the lead is under the pass mark, and can run again', async () => {
    const { id } = await backend.startLead({ ...input, passMark: 90 }, member())
    now += STEP_MS * 20
    const run = (await backend.run(id))!
    expect(run).toMatchObject({ state: 'stopped', lead: { status: 'not-a-fit', stepsDone: 2 } })
    expect(run.results.pains).toBeUndefined()
    await backend.rerun(id, { passMark: 60, start: 'research' })
    now += STEP_MS * 7
    expect((await backend.run(id))!.state).toBe('finished')
  })
  it('can run again from any finished step, and keeps what came before', async () => {
    const { id } = await backend.startLead(input, member())
    expect((await backend.run(id))!.startingPoints).toEqual([])
    now += STEP_MS * 7
    expect((await backend.run(id))!.startingPoints.map(p => p.step)).toEqual(STEPS.map(s => s.id))
    const run = await backend.rerun(id, { passMark: 60, start: 'match' })
    expect(run.steps.map(s => s.state)).toEqual(['done', 'done', 'done', 'done', 'working', 'waiting', 'waiting'])
    expect(run.steps.filter(s => s.reused)).toHaveLength(4)
    now += STEP_MS * 3
    expect((await backend.run(id))!.state).toBe('finished')
  })
  it('reuses the score only when the pass mark allows it', async () => {
    const { id } = await backend.startLead({ ...input, passMark: 90 }, member())
    now += STEP_MS * 2
    expect((await backend.run(id))!.startingPoints.map(p => p.step)).toEqual(['research', 'qualify', 'pains'])
    await expect(backend.rerun(id, { passMark: 90, start: 'pains' })).rejects.toThrow('scored 72')
    await expect(backend.rerun(id, { passMark: 60, start: 'rank' })).rejects.toThrow('haven’t finished')
    expect(await backend.rerun(id, { passMark: 70, start: 'pains' })).toMatchObject({ state: 'running', lead: { stepsDone: 2, score: 72 } })
  })
  it('adds up: the five scores make the total for every sample lead', async () => {
    for (const lead of data.leads) {
      await backend.run(lead.id)
      now += STEP_MS * 8
      const { qualify } = (await backend.run(lead.id))!.results
      expect(qualify!.criteria.reduce((sum, c) => sum + c.score, 0)).toBe(qualify!.total)
      expect(qualify!.criteria.every(c => c.score <= 20)).toBe(true)
    }
  })
  it('has no run for a lead that doesn’t exist', async () => {
    expect(await backend.run('nope')).toBeNull()
  })
})

describe('the email', () => {
  const all = async () => (await backend.review('lumeva', member()))!.confirmations.map(c => c.id)
  async function save(words: Record<string, string>, subject?: string) {
    const email = (await backend.review('lumeva', member()))!
    return backend.saveEmail('lumeva', { subject: subject ?? email.subject, lines: email.lines.map(({ id, text }) => ({ id, text: words[id] ?? text })) }, member())
  }
  it('won’t send without a mailbox or with something unconfirmed', async () => {
    await expect(backend.sendEmail('lumeva', await all(), member())).rejects.toThrow('mailbox')
    await mailbox()
    await expect(backend.sendEmail('lumeva', [], member())).rejects.toThrow('Confirm')
  })
  it('sends once', async () => {
    await mailbox()
    expect((await backend.sendEmail('lumeva', await all(), member())).sentAt).toBeTruthy()
    await expect(backend.sendEmail('lumeva', await all(), member())).rejects.toThrow('already been sent')
    await expect(backend.rewriteEmail('lumeva', 'Shorter', member())).rejects.toThrow('already been sent')
  })
  it('needs checking again after an edit', async () => {
    await mailbox()
    const [line] = (await backend.review('lumeva', member()))!.lines
    expect((await save({})).checks).toBe('passed')
    await expect(backend.checkEmail('lumeva', member())).rejects.toThrow('Nothing has changed')
    const edited = await save({ [line!.id]: 'New opening.' }, 'New subject')
    expect(edited).toMatchObject({ checks: 'stale', subject: 'New subject' })
    expect(edited.lines[0]!.trail[0]!.kind).toBe('yours')
    await expect(backend.sendEmail('lumeva', await all(), member())).rejects.toThrow('checks')
    expect((await backend.checkEmail('lumeva', member())).job).toMatchObject({ kind: 'check', step: 'check' })
    await expect(backend.sendEmail('lumeva', [], member())).rejects.toThrow('still working')
    await expect(save({})).rejects.toThrow('still working')
    now += STEP_MS
    expect((await backend.sendEmail('lumeva', await all(), member())).sentAt).toBeTruthy()
  })
  it('won’t send an email that failed its checks', async () => {
    await mailbox()
    await expect(backend.sendEmail('marlow', [], member())).rejects.toThrow('checks')
  })
  it('keeps what each person says about a check, and changes nothing else', async () => {
    const before = (await backend.review('marlow', member()))!
    const say = (agrees: boolean | null, reason = '', draft = before.draft!) => backend.judgeCheck('marlow', { draft, check: 'specific', agrees, reason }, member())
    const mine = (review: typeof before) => review.judged!.find(c => c.id === 'specific')!.feedback
    const after = await say(false, 'It names their site')
    expect(mine(after)).toEqual({ agrees: false, reason: 'It names their site' })
    expect({ ...after, judged: [] }).toEqual({ ...before, judged: [] })
    expect(mine((await backend.review('marlow', data.members[1]!))!)).toBeNull()
    expect(mine(await say(null))).toBeNull()
    await expect(say(true, '', 1)).rejects.toThrow('has changed')
  })
  it('removes a line, and refuses one that no longer exists', async () => {
    const before = (await backend.review('lumeva', member()))!
    const [gone, ...rest] = before.lines
    const edited = await backend.saveEmail('lumeva', { subject: before.subject, lines: rest.map(({ id, text }) => ({ id, text })) }, member())
    expect(edited.lines).toEqual(rest)
    await expect(backend.saveEmail('lumeva', { subject: 'x', lines: [{ id: gone!.id, text: 'x' }] }, member())).rejects.toThrow('has changed')
  })
  it('writes the email again around another service, and only one from the shortlist', async () => {
    const before = (await backend.run('lumeva'))!.results.match!
    const other = before.others.find(s => s.name === 'Revenue Engine™')!
    await expect(backend.leadWithService('lumeva', before.best.name, member())).rejects.toThrow('other matches')
    expect((await backend.leadWithService('lumeva', other.name, member())).job).toMatchObject({ kind: 'service', step: 'write' })
    now += STEP_MS * 2
    const review = (await backend.review('lumeva', member()))!
    expect(review.job).toBeNull()
    expect(review.lines.map(l => l.text).join(' ')).toContain(other.name)
    const { lead, results } = (await backend.run('lumeva'))!
    expect(lead.offer).toBe(other.name)
    expect(results.match!.best.name).toBe(other.name)
    expect(results.match!.others[0]!.name).toBe(before.best.name)
    expect(results.match!.note).toContain(before.best.name)
    // Matching again lets the engine choose for itself.
    await backend.rerun('lumeva', { passMark: 60, start: 'match' })
    now += STEP_MS * 3
    expect((await backend.run('lumeva'))!.results.match!.best.name).toBe(before.best.name)
  })
  it('writes and checks a new draft for a rewrite, and drops earlier edits', async () => {
    await save({ 'line-1': 'Mine.' })
    expect((await backend.rewriteEmail('lumeva', 'Warmer', member())).job).toMatchObject({ kind: 'rewrite', step: 'write' })
    expect((await backend.leads()).find(l => l.id === 'lumeva')!.note).toBe('Being rewritten')
    now += STEP_MS
    expect((await backend.review('lumeva', member()))!.job).toMatchObject({ step: 'check' })
    now += STEP_MS
    expect((await backend.review('lumeva', member()))!).toMatchObject({ job: null, checks: 'passed' })
    const run = (await backend.run('lumeva'))!
    expect(run.results.write!.drafts.filter(d => d.kept)).toHaveLength(1)
    expect(run.results.write!.drafts).toHaveLength(3)
    expect((await backend.review('lumeva', member()))!.lines[0]!.text).not.toBe('Mine.')
  })
  it('routes a matched lead to the team that sells the service', async () => {
    expect((await backend.leads()).find(l => l.id === 'orchid')).toMatchObject({ teamId: 'partnerships' })
    await backend.deleteTeam('partnerships')
    expect((await backend.leads()).find(l => l.id === 'orchid')).toMatchObject({ teamId: null })
  })
})
