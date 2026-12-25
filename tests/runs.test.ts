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
    expect((await backend.run(id))!.state).toBe('finished')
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
  it('won’t send without a mailbox or with something unconfirmed', async () => {
    await expect(backend.sendEmail('lumeva', await all(), member())).rejects.toThrow('mailbox')
    await mailbox()
    await expect(backend.sendEmail('lumeva', [], member())).rejects.toThrow('Confirm')
  })
  it('sends once', async () => {
    await mailbox()
    expect((await backend.sendEmail('lumeva', await all(), member())).sentAt).toBeTruthy()
    await expect(backend.sendEmail('lumeva', await all(), member())).rejects.toThrow('already been sent')
    await expect(backend.rewriteEmail('lumeva', 'Shorter')).rejects.toThrow('already been sent')
  })
  it('needs checking again after an edit', async () => {
    await mailbox()
    const [line] = (await backend.review('lumeva', member()))!.lines
    expect((await backend.saveEmail('lumeva', { lines: [{ id: line!.id, text: line!.text }] }, member())).checks).toBe('passed')
    const edited = await backend.saveEmail('lumeva', { lines: [{ id: line!.id, text: 'New opening.' }] }, member())
    expect(edited).toMatchObject({ checks: 'stale' })
    expect(edited.lines[0]!.trail[0]!.kind).toBe('yours')
    await expect(backend.sendEmail('lumeva', await all(), member())).rejects.toThrow('checks')
    await backend.checkEmail('lumeva', member())
    expect((await backend.sendEmail('lumeva', await all(), member())).sentAt).toBeTruthy()
  })
  it('won’t send an email that failed its checks', async () => {
    await mailbox()
    await expect(backend.sendEmail('marlow', [], member())).rejects.toThrow('checks')
  })
  it('goes back to Write for a rewrite and drops earlier edits', async () => {
    await backend.saveEmail('lumeva', { lines: [{ id: 'line-1', text: 'Mine.' }] }, member())
    expect((await backend.rewriteEmail('lumeva', 'Warmer')).steps.findIndex(s => s.state === 'working')).toBe(5)
    now += STEP_MS * 2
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
