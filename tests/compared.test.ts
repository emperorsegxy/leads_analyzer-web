import { describe, expect, it } from 'vitest'
import { rerunSchema } from '../shared/contract'
import { comparedView, rerunNote } from '../app/utils/compared'

const nothing = { new: [], gone: [], facts: [] }

describe('comparing a run with the last one', () => {
  it('says what was kept when nothing changed', () => {
    const view = comparedView({ state: 'same', ...nothing }, ['match', 'qualify', 'pains', 'rank'])
    expect(view).toEqual({ title: 'Nothing that matters has changed since the last run', note: 'So Qualify, Pains, Rank and Match are kept from that run.', groups: [] })
    expect(comparedView({ state: 'same', ...nothing }, ['qualify'])!.note).toBe('So Qualify is kept from that run.')
  })
  it('lists only the kinds of change there were', () => {
    const view = comparedView({ state: 'changed', new: ['Hiring a nurse'], gone: [], facts: ['Employees: 40'] }, ['match'])
    expect(view!.groups).toEqual([{ name: 'New', items: ['Hiring a nurse'] }, { name: 'Facts', items: ['Employees: 40'] }])
  })
  it('doesn’t call news it knew before new', () => {
    const view = comparedView({ state: 'changed', ...nothing, back: ['515 website visits in November'] }, [])
    expect(view!.groups).toEqual([{ name: 'Found again', items: ['515 website visits in November'] }])
  })
  it('explains a run that started over, and stays quiet on first, older and unknown ones', () => {
    expect(comparedView({ state: 'rules', ...nothing }, [])!.title).toBe('Everything was worked out again')
    for (const compared of [undefined, null, { state: 'first', ...nothing }, { state: 'later', ...nothing }]) expect(comparedView(compared, [])).toBeNull()
  })
})

describe('running again from Research', () => {
  it('says which steps wait for a change', () => {
    expect((['research', 'qualify', 'match', 'write'] as const).map(id => rerunNote(id, true, false))).toEqual(['Starts here', 'If something changed', 'If something changed', 'Runs again'])
    expect(rerunNote('qualify', true, true)).toBe('Runs again')
    expect(rerunNote('qualify', false, false)).toBe('Runs again')
  })
  it('sends a fresh start only when it was asked for', () => {
    expect(rerunSchema.parse({ passMark: 60, fresh: true })).toMatchObject({ start: 'research', fresh: true })
    expect(rerunSchema.parse({ passMark: 60 })).not.toHaveProperty('fresh')
  })
})
