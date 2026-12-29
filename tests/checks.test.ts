import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { checksPassed, missedReasons } from '../app/utils/checks'

describe('the badge on an email', () => {
  it.each([
    [{ passedChecks: 9, totalChecks: 9, leftOutChecks: [] }, 'Passed all 9 checks'],
    [{ passedChecks: 8, totalChecks: 9, leftOutChecks: ['Timely'] }, 'Passed 8 of 9, 1 left out'],
    [{ passedChecks: 7, totalChecks: 9, leftOutChecks: ['Timely'] }, 'Passed 7 of 9, 1 missed, 1 left out'],
    [{ passedChecks: 8, totalChecks: 9, leftOutChecks: [] }, 'Passed 8 of 9, 1 missed'],
    // An API from before the counts.
    [{}, 'Passed its checks'],
  ])('matches the run', (review, words) => expect(checksPassed(review)).toBe(words))
})

describe('why a draft missed', () => {
  const check = (name: string, more: object) => ({ id: name, name, question: '', score: 3, passed: false, ...more })
  it('says a shared reason once, and leaves out what passed or wasn’t judged', () => {
    expect(missedReasons([check('Grounded', { why: 'Old news.' }), check('Timely', { why: 'Old news.' }), check('Kind', { why: 'Too pushy.' }),
      check('Warm', { passed: true }), check('Style', { note: 'Not judged.' })])).toEqual([{ names: 'Grounded, Timely', why: 'Old news.' }, { names: 'Kind', why: 'Too pushy.' }])
  })
  it('says nothing for an API that doesn’t send reasons yet', () => expect(missedReasons([check('Grounded', {})])).toEqual([]))
})

describe('a disabled button', () => {
  const css = readFileSync('app/assets/css/base.css', 'utf8')
  const tokens = readFileSync('app/assets/css/tokens.css', 'utf8')
  const colour = (name: string) => tokens.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`))![1]!
  const light = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
    .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i]!, 0)

  it('keeps its colours under the mouse, and they can be read', () => {
    const rule = css.indexOf('.btn:disabled:hover')
    expect(rule).toBeGreaterThan(Math.max(...['.btn.primary:hover', '.btn.quiet:hover', '.btn:hover'].map(name => css.indexOf(name))))
    const [text, back] = [light(colour('ink-muted')), light(colour('grey-tint'))]
    expect((Math.max(text, back) + 0.05) / (Math.min(text, back) + 0.05)).toBeGreaterThan(4.5)
  })
})
