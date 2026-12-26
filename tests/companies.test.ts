import { beforeEach, describe, expect, it } from 'vitest'
import type { LeadInput, Member } from '../shared/contract'
import { samePerson } from '../shared/contract'
import type { Backend } from '../server/utils/backend'
import { createSampleBackend } from '../server/utils/sampleBackend'
import { createSampleData } from '../server/data/sample'
import { STEP_MS } from '../server/utils/sampleRuns'

const input: LeadInput = { company: 'Harbour Clinics', website: 'https://harbour.example', contactName: 'Priya Shah', contactTitle: 'Managing Director', contactEmail: 'priya@harbour.example', industry: '', location: '', employees: '', revenue: '', notes: '', passMark: 60 }
const { passMark: _, ...details } = input
let backend: Backend
let now: number
let owner: Member
beforeEach(async () => {
  now = 1_000_000
  backend = createSampleBackend(createSampleData(), () => now)
  owner = (await backend.memberByEmail('tobi@3gs.network'))!
})
const finish = () => (now += STEP_MS * 8)

it.each([['Priya Shah', ' priya  SHAH '], ['Zoë Ade', 'zoë ade']])('%s and %s are the same person', (a, b) => expect(samePerson(a, b)).toBe(true))

describe('one lead per person', () => {
  it('refuses someone we already have, however it is typed', async () => {
    await backend.startLead(input, owner)
    await expect(backend.startLead({ ...input, website: 'https://www.harbour.example/about', contactName: 'priya shah' }, owner)).rejects.toThrow('You already have')
  })
  it('groups everyone at one company', async () => {
    const first = await backend.startLead(input, owner)
    const second = await backend.startLead({ ...input, contactName: 'Ama Mensah' }, owner)
    expect(second.companyKey).toBe(first.companyKey)
    expect((await backend.sameCompany('https://www.harbour.example/team')).map(l => l.contact)).toEqual(['Ama Mensah', 'Priya Shah'])
  })
})

describe('correcting a lead', () => {
  it('saves an address without running anything', async () => {
    const { id } = await backend.startLead(input, owner)
    finish()
    await backend.correctAddress(id, 'p.shah@harbour.example')
    expect(await backend.review(id, owner)).toMatchObject({ to: { email: 'p.shah@harbour.example' }, checks: 'passed' })
    expect(await backend.history(id)).toHaveLength(1)
  })
  it('runs again from Research for anything else, and keeps the run before', async () => {
    const { id } = await backend.startLead(input, owner)
    finish()
    const change = { ...details, contactName: 'Ama Mensah' }
    await expect(backend.rerun(id, { passMark: 60, start: 'write', details: change })).rejects.toThrow('Start from Research')
    expect(await backend.rerun(id, { passMark: 60, start: 'research', details: change })).toMatchObject({ state: 'running', contact: { name: 'Ama Mensah' }, lead: { runs: 2 } })
    const [latest, first] = await backend.history(id)
    expect([latest!.contact, latest!.state, first!.contact, first!.state]).toEqual(['Ama Mensah', 'running', 'Priya Shah', 'finished'])
    expect(await backend.earlierRun(id, first!.id)).toMatchObject({ contact: { name: 'Priya Shah' }, startingPoints: [] })
    expect(await backend.earlierRun(id, 'nope')).toBeNull()
  })
  it('treats details sent back unchanged as no change', async () => {
    const { id } = await backend.startLead(input, owner)
    finish()
    await backend.rerun(id, { passMark: 60, start: 'write', details })
    expect((await backend.history(id))[0]).toMatchObject({ start: 'write' })
  })
  it('can’t turn a lead into someone we already have', async () => {
    await backend.startLead(input, owner)
    const { id } = await backend.startLead({ ...input, contactName: 'Ama Mensah' }, owner)
    finish()
    await expect(backend.rerun(id, { passMark: 60, start: 'research', details })).rejects.toThrow('already have Priya Shah')
  })
})
