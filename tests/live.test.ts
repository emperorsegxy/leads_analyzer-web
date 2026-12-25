import { describe, expect, it, vi } from 'vitest'
import type { Run } from '../shared/contract'
import { leadInputSchema } from '../shared/contract'
import { createSampleData } from '../server/data/sample'
import { eventStream, readEvents } from '../server/utils/eventStream'
import { createSampleBackend } from '../server/utils/sampleBackend'
import { STEP_MS } from '../server/utils/sampleRuns'

const bytes = (...parts: string[]) => new ReadableStream<Uint8Array>({
  start(controller) {
    for (const part of parts) controller.enqueue(new TextEncoder().encode(part))
    controller.close()
  },
})
const all = async <T>(items: AsyncIterable<T>) => {
  const found: T[] = []
  for await (const item of items) found.push(item)
  return found
}

describe('reading events', () => {
  it('puts back together events that arrive in pieces, and skips pings', async () => {
    expect(await all(readEvents(bytes(': ping\n\nda', 'ta: {"a":', '1}\n', '\ndata: {"a":2}\r\n\r\n: ping\n\n')))).toEqual([{ a: 1 }, { a: 2 }])
  })
  it('keeps letters that are split between two pieces', async () => {
    const whole = new TextEncoder().encode('data: "™"\n\n')
    const body = new ReadableStream<Uint8Array>({ start(c) { c.enqueue(whole.slice(0, 8)); c.enqueue(whole.slice(8)); c.close() } })
    expect(await all(readEvents(body))).toEqual(['™'])
  })
})

describe('sending events', () => {
  it('sends every item, then closes and stops the source', async () => {
    const stop = new AbortController()
    async function* source() { yield { n: 1 }; yield { n: 2 } }
    const reply = await eventStream(source(), stop)
    expect(reply.headers.get('content-type')).toBe('text/event-stream')
    expect(await all(readEvents(reply.body!))).toEqual([{ n: 1 }, { n: 2 }])
    expect(stop.signal.aborted).toBe(true)
  })
  it('stops the source when the person leaves', async () => {
    const stop = new AbortController()
    async function* source() { yield 1; await new Promise(resolve => stop.signal.addEventListener('abort', resolve)) }
    const reader = (await eventStream(source(), stop)).body!.getReader()
    await reader.read()
    await reader.cancel()
    expect(stop.signal.aborted).toBe(true)
  })
  it('fails before the stream opens when the lead is missing', async () => {
    const backend = createSampleBackend()
    const stop = new AbortController()
    await expect(eventStream(backend.watchRun('nope', stop.signal), stop)).rejects.toThrow('no longer exists')
  })
  it('closes when the source breaks, so the browser reconnects', async () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {})
    async function* source() { yield 1; throw new Error('API went away') }
    const reply = await eventStream(source(), new AbortController())
    expect(await all(readEvents(reply.body!))).toEqual([1])
    expect(quiet).toHaveBeenCalledOnce()
    quiet.mockRestore()
  })
})

describe('watching a sample run', () => {
  it('sends changes only, and ends with the run', async () => {
    let now = 1_000_000
    const backend = createSampleBackend(createSampleData(), () => (now += STEP_MS / 6))
    const input = leadInputSchema.parse({ company: 'Acme', website: 'acme.example.com', contactName: 'Ada Obi', contactTitle: 'Director', contactEmail: 'ada@acme.example.com', passMark: 90 })
    const { id } = await backend.startLead(input, createSampleData().members[0]!)
    const runs: Run[] = await all(backend.watchRun(id, new AbortController().signal))
    expect(runs.at(-1)!.state).toBe('stopped')
    expect(runs.map(r => r.steps.filter(s => s.state === 'done').length)).toEqual([...runs.map(r => r.steps.filter(s => s.state === 'done').length)].sort())
    const states = runs.map(r => JSON.stringify({ ...r, seconds: 0 }))
    expect(new Set(states).size).toBe(states.length)
  })
})

describe('watching a sample email', () => {
  it('follows a rewrite to the end', async () => {
    let now = 1_000_000
    const data = createSampleData()
    const backend = createSampleBackend(data, () => (now += STEP_MS / 12))
    const reader = data.members[0]!
    await backend.rewriteEmail('lumeva', 'Warmer', reader)
    const seen = await all(backend.watchReview('lumeva', reader, new AbortController().signal))
    expect([...new Set(seen.map(r => r.job?.step))]).toEqual(['write', 'check', undefined])
    expect(seen.at(-1)!.checks).toBe('passed')
  })
})
