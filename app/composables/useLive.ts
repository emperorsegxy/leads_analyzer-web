const RETRY_MS = 5000

/**
 * Loads something, then keeps it live while `going` says it's still changing. The
 * server sends each change to `${url}/events`, so nothing here asks for updates.
 */
export function useLive<T>(key: string, url: string, going: (item: T) => boolean) {
  const request = useFetch<T>(url, { key })
  const { error, refresh } = request
  const data = request.data as Ref<T | undefined>
  const live = computed(() => !error.value && !!data.value && going(data.value))

  let source: EventSource | undefined
  let retry: ReturnType<typeof setTimeout> | undefined
  function stop() {
    source?.close()
    clearTimeout(retry)
  }
  function follow() {
    stop()
    if (!live.value) return
    source = new EventSource(`${url}/events`)
    source.onmessage = message => (data.value = JSON.parse(message.data))
    source.onerror = () => {
      // A dropped connection reconnects by itself. A refused one doesn't, so find out why, then try again.
      if (source?.readyState !== EventSource.CLOSED) return
      retry = setTimeout(async () => {
        await refresh()
        follow()
      }, RETRY_MS)
    }
  }

  /** Seconds since the last update, because updates only come when something changes. */
  const waited = ref(0)
  let since = 0
  let ticker: ReturnType<typeof setInterval> | undefined
  watch(data, () => {
    since = Date.now()
    waited.value = 0
  })

  onMounted(() => {
    since = Date.now()
    ticker = setInterval(() => { if (live.value) waited.value = Math.floor((Date.now() - since) / 1000) }, 1000)
    watch(live, follow, { immediate: true })
  })
  onBeforeUnmount(() => {
    stop()
    clearInterval(ticker)
  })
  return { ready: request, data, error, refresh, live, waited }
}
