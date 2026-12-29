import type { Check, Review } from '#shared/contract'

/** "Passed 8 of 9, 1 left out", so a check nobody could judge isn't hidden behind a pass. */
export function checksPassed(review: Pick<Review, 'passedChecks' | 'totalChecks' | 'leftOutChecks'>): string {
  const { passedChecks: passed = 0, totalChecks: total = 0, leftOutChecks = [] } = review
  if (!total) return 'Passed its checks'
  if (passed === total) return `Passed all ${total} checks`
  const left = leftOutChecks.length, missed = total - passed - left
  return [`Passed ${passed} of ${total}`, missed > 0 && `${missed} missed`, left && `${left} left out`].filter(Boolean).join(', ')
}

/** Why a draft missed its checks. One rule can fail several, so the same reason is said once. */
export function missedReasons(checks: Check[]): { names: string, why: string }[] {
  const names = new Map<string, string[]>()
  for (const { name, passed, note, why } of checks) if (!passed && !note && why) names.set(why, [...names.get(why) ?? [], name])
  return [...names].map(([why, all]) => ({ names: all.join(', '), why }))
}
