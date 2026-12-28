import type { Compared, StepId } from '#shared/contract'
import { STEPS } from '#shared/contract'

/** The steps a run from Research keeps from the last run, until something they rest on changes. */
const STEADY: StepId[] = ['qualify', 'pains', 'rank', 'match']

/** What a step will do when the run starts from Research. */
export const rerunNote = (step: StepId, canKeep: boolean, fresh: boolean) =>
  step === 'research' ? 'Starts here' : canKeep && !fresh && STEADY.includes(step) ? 'If something changed' : 'Runs again'

export interface ComparedView { title: string, note: string, groups: { name: string, items: string[] }[] }

const listOf = (steps: StepId[]) => {
  const names = steps.map(id => STEPS.find(s => s.id === id)!.name)
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0] ?? ''
}

/** Copy for the Research step. Null when there was nothing to compare with, or a newer API says something unknown. */
export function comparedView(compared: Compared | null | undefined, kept: StepId[]): ComparedView | null {
  if (!compared) return null
  const names = listOf(STEADY.filter(id => kept.includes(id)))
  if (compared.state === 'same') return { title: 'Nothing that matters has changed since the last run', note: names ? `So ${names} ${kept.length > 1 ? 'are' : 'is'} kept from that run.` : 'So its results are kept.', groups: [] }
  if (compared.state === 'rules') return { title: 'Everything was worked out again', note: 'The lead’s details, your services or the scoring rules changed since the last run.', groups: [] }
  if (compared.state !== 'changed') return null
  const groups = [
    { name: 'New', items: compared.new },
    { name: 'Found again', items: compared.back ?? [] },
    { name: 'Couldn’t be confirmed again', items: compared.gone },
    { name: 'Facts', items: compared.facts },
  ].filter(group => group.items.length)
  return { title: 'What changed since the last run', note: 'Only the parts this touches were worked out again.', groups }
}
