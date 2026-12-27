export interface Spot { x: number, y: number, size: number }

/** Nudges overlapping circles apart so each one can be read and tapped. Everything is in pixels. */
export function spread(spots: Spot[], width: number, height: number, gap = 4): Spot[] {
  const out = spots.map(s => ({ ...s }))
  const inside = (value: number, max: number) => Math.min(max, Math.max(0, value))
  for (let round = 0; round < 60; round++) {
    let moved = false
    for (let i = 0; i < out.length; i++) {
      for (let j = i + 1; j < out.length; j++) {
        const a = out[i]!, b = out[j]!
        const dx = b.x - a.x, dy = b.y - a.y
        const apart = Math.hypot(dx, dy), short = (a.size + b.size) / 2 + gap - apart
        if (short < 0.5) continue
        moved = true
        // Two circles on the same spot have no direction, so each pair gets its own.
        const angle = apart > 0.01 ? Math.atan2(dy, dx) : i + j * 2
        const x = Math.cos(angle) * short / 2, y = Math.sin(angle) * short / 2
        a.x = inside(a.x - x, width); a.y = inside(a.y - y, height)
        b.x = inside(b.x + x, width); b.y = inside(b.y + y, height)
      }
    }
    if (!moved) break
  }
  return out
}
