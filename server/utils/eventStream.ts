/** Proxies close connections that go quiet, so a comment goes out this often. */
const PING_MS = 20_000
/** Vercel cuts requests off at five minutes, so this ends a little earlier. The browser reconnects by itself, and each new connection checks the person's access again. */
const LONGEST_MS = 4.5 * 60_000

/** Sends each item to the browser as a server-sent event. `stop` ends the source when the person leaves. */
export async function eventStream<T>(source: AsyncIterable<T>, stop: AbortController): Promise<Response> {
  const items = source[Symbol.asyncIterator]()
  // Read before answering, so a missing lead is still a normal 404.
  const first = await items.next()
  const encoder = new TextEncoder()
  let gone = false
  let ping: ReturnType<typeof setInterval>
  let limit: ReturnType<typeof setTimeout>
  const end = () => {
    clearInterval(ping)
    clearTimeout(limit)
    stop.abort()
  }

  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      const send = (text: string) => { if (!stop.signal.aborted) controller.enqueue(encoder.encode(text)) }
      ping = setInterval(send, PING_MS, ': ping\n\n')
      limit = setTimeout(end, LONGEST_MS)
      void (async () => {
        try {
          for (let item = first; !item.done; item = await items.next()) send(`data: ${JSON.stringify(item.value)}\n\n`)
        }
        catch (error) {
          // Closing makes the browser reconnect, which starts again from the current state.
          if (!stop.signal.aborted) console.error('A live update stream broke', error)
        }
        end()
        if (!gone) controller.close()
      })()
    },
    cancel() {
      gone = true
      end()
    },
  })
  return new Response(body, {
    headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-cache, no-transform', 'x-accel-buffering': 'no' },
  })
}

/** Reads server-sent events from another server. */
export async function* readEvents<T>(body: ReadableStream<Uint8Array>): AsyncGenerator<T> {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  let waiting = ''
  try {
    for (let part = await reader.read(); !part.done; part = await reader.read()) {
      waiting += decoder.decode(part.value, { stream: true }).replaceAll('\r', '')
      const events = waiting.split('\n\n')
      waiting = events.pop()!
      for (const event of events) {
        const data = event.split('\n').filter(line => line.startsWith('data:')).map(line => line.slice(5)).join('\n')
        if (data) yield JSON.parse(data) as T
      }
    }
  }
  finally {
    await reader.cancel().catch(() => {})
  }
}
