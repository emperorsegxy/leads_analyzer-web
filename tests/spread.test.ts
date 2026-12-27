import { describe, expect, it } from 'vitest'
import { spread } from '../app/utils/spread'

const closest = (spots: { x: number, y: number, size: number }[]) => Math.min(...spots.flatMap((a, i) => spots.slice(i + 1).map(b => Math.hypot(a.x - b.x, a.y - b.y) - (a.size + b.size) / 2)))

describe('bubbles on the priority map', () => {
  it('leaves bubbles that are apart where they are', () => {
    const spots = [{ x: 10, y: 10, size: 44 }, { x: 200, y: 200, size: 44 }]
    expect(spread(spots, 230, 250)).toEqual(spots)
  })
  it('separates bubbles that cover each other, and keeps them on the map', () => {
    const spots = [{ x: 180, y: 140, size: 54 }, { x: 170, y: 120, size: 44 }, { x: 130, y: 60, size: 44 }, { x: 120, y: 50, size: 44 }]
    const out = spread(spots, 230, 250)
    expect(closest(out)).toBeGreaterThan(0)
    expect(out.every(s => s.x >= 0 && s.x <= 230 && s.y >= 0 && s.y <= 250)).toBe(true)
  })
  it('separates bubbles with exactly the same scores, even in a corner', () => {
    expect(closest(spread(Array.from({ length: 4 }, () => ({ x: 230, y: 250, size: 44 })), 230, 250))).toBeGreaterThan(0)
  })
})
