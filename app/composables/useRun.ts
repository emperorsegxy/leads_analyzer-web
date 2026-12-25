/** Keeps a run up to date while it's going. Rests while the tab is hidden and stops once the run ends. */
export function useRun(leadId: string, every = 1000) {
  const request = useFetch(`/api/leads/${leadId}/run`, { key: `run-${leadId}` })
  const { data: run, error, refresh } = request
  let timer: ReturnType<typeof setTimeout> | undefined

  function schedule() {
    clearTimeout(timer)
    if (run.value?.state !== 'running' || document.hidden) return
    timer = setTimeout(async () => {
      await refresh()
      schedule()
    }, every)
  }
  const wake = () => { if (!document.hidden && run.value?.state === 'running') refresh().then(schedule) }
  onMounted(() => {
    schedule()
    document.addEventListener('visibilitychange', wake)
  })
  watch(() => run.value?.state, () => { if (import.meta.client) schedule() })
  onBeforeUnmount(() => {
    clearTimeout(timer)
    document.removeEventListener('visibilitychange', wake)
  })
  return { ready: request, run, error, refresh }
}
