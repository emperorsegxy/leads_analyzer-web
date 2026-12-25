import type { Run } from '#shared/contract'

/** A run, kept live until it ends. */
export function useRun(leadId: string) {
  const { data: run, waited, ...rest } = useLive<Run>(`run-${leadId}`, `/api/leads/${leadId}/run`, r => ['queued', 'running'].includes(r.state))
  const seconds = computed(() => (run.value?.seconds ?? 0) + (run.value?.state === 'running' ? waited.value : 0))
  return { ...rest, run, seconds }
}
