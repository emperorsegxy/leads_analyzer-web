import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import * as vue from 'vue'

type Reply = { state: string, seconds: number }
const run = vue.ref<Reply>()
const error = vue.ref<object>()
const refresh = vi.fn(async () => {})
let sources: Source[]
class Source {
  static CLOSED = 2
  readyState = 1
  onmessage?: (e: { data: string }) => void
  onerror?: () => void
  constructor(readonly url: string) { sources.push(this) }
  close() { this.readyState = 2 }
}
let scope: vue.EffectScope
let leave: () => void

async function open() {
  for (const name of ['ref', 'computed', 'watch'] as const) vi.stubGlobal(name, vue[name])
  vi.stubGlobal('onMounted', (f: () => void) => f())
  vi.stubGlobal('onBeforeUnmount', (f: () => void) => { leave = f })
  vi.stubGlobal('useFetch', () => ({ data: run, error, refresh }))
  vi.stubGlobal('EventSource', Source)
  vi.stubGlobal('useLive', (await import('../app/composables/useLive')).useLive)
  const { useRun } = await import('../app/composables/useRun')
  return scope.run(() => useRun('acme'))!
}
beforeEach(() => {
  vi.useFakeTimers()
  sources = []
  run.value = { state: 'running', seconds: 10 }
  error.value = undefined
  refresh.mockClear()
  scope = vue.effectScope()
})
afterEach(() => { scope.stop(); vi.unstubAllGlobals(); vi.useRealTimers() })
const openNow = () => sources.filter(s => s.readyState !== 2).length

it('opens one stream, shows what arrives, and closes when the run ends', async () => {
  await open()
  expect(sources.map(s => s.url)).toEqual(['/api/leads/acme/run/events'])
  sources[0]!.onmessage!({ data: '{"state":"running","seconds":12}' })
  expect(run.value!.seconds).toBe(12)
  await vi.advanceTimersByTimeAsync(60_000)
  expect(refresh).not.toHaveBeenCalled()
  sources[0]!.onmessage!({ data: '{"state":"finished","seconds":80}' })
  await vue.nextTick()
  expect([sources.length, openNow()]).toEqual([1, 0])
})
it('keeps the clock going between updates, and stops it at the end', async () => {
  const { seconds } = await open()
  await vi.advanceTimersByTimeAsync(5000)
  expect(seconds.value).toBe(15)
  sources[0]!.onmessage!({ data: '{"state":"finished","seconds":16}' })
  await vi.advanceTimersByTimeAsync(5000)
  expect(seconds.value).toBe(16)
})
it('opens nothing for a finished run, until it is run again', async () => {
  run.value = { state: 'finished', seconds: 80 }
  await open()
  expect(sources).toHaveLength(0)
  run.value = { state: 'queued', seconds: 0 }
  await vue.nextTick()
  expect(openNow()).toBe(1)
})
it('leaves dropped connections to the browser, and retries refused ones', async () => {
  await open()
  sources[0]!.onerror!()
  await vi.advanceTimersByTimeAsync(10_000)
  expect(sources).toHaveLength(1)
  sources[0]!.readyState = 2
  sources[0]!.onerror!()
  await vi.advanceTimersByTimeAsync(10_000)
  expect(refresh).toHaveBeenCalledOnce()
  expect([sources.length, openNow()]).toEqual([2, 1])
})
it('closes when someone leaves the page', async () => {
  await open()
  leave()
  await vi.advanceTimersByTimeAsync(10_000)
  expect(openNow()).toBe(0)
})
