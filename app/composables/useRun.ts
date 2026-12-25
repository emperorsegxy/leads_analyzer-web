const RETRY_MS = 5000

/** Loads a run, then keeps it live. The server sends each change, so nothing here asks for updates. */
export function useRun(leadId: string) {
  const request = useFetch(`/api/leads/${leadId}/run`, { key: `run-${leadId}` })
  const { data: run, error, refresh } = request
  const live = computed(() => !error.value && ['queued', 'running'].includes(run.value?.state ?? ''))

  let source: EventSource | undefined
  let retry: ReturnType<typeof setTimeout> | undefined
  function stop() {
    source?.close()
    clearTimeout(retry)
  }
  function follow() {
    stop()
    if (!live.value) return
    source = new EventSource(`/api/leads/${leadId}/run/events`)
    source.onmessage = ({ data }) => (run.value = JSON.parse(data))
    source.onerror = () => {
      // A dropped connection reconnects by itself. A refused one doesn't, so find out why, then try again.
      if (source?.readyState !== EventSource.CLOSED) return
      retry = setTimeout(async () => {
        await refresh()
        follow()
      }, RETRY_MS)
    }
  }

  // Updates only come when something changes, so the clock runs here in between.
  const waited = ref(0)
  const seconds = computed(() => (run.value?.seconds ?? 0) + waited.value)
  let since = 0
  let ticker: ReturnType<typeof setInterval> | undefined
  watch(run, () => {
    since = Date.now()
    waited.value = 0
  })

  onMounted(() => {
    since = Date.now()
    ticker = setInterval(() => { if (run.value?.state === 'running') waited.value = Math.floor((Date.now() - since) / 1000) }, 1000)
    watch(live, follow, { immediate: true })
  })
  onBeforeUnmount(() => {
    stop()
    clearInterval(ticker)
  })
  return { ready: request, run, error, refresh, live, seconds }
}
