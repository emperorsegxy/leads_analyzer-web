import type { Review } from '#shared/contract'

/** The email, kept live while the agents check or rewrite it. */
export function useReview(leadId: string) {
  const { data: review, waited, ...rest } = useLive<Review>(`email-${leadId}`, `/api/leads/${leadId}/email`, r => !!r.job)
  const job = computed(() => review.value?.job ?? null)
  const seconds = computed(() => (job.value?.seconds ?? 0) + (job.value?.state === 'running' ? waited.value : 0))
  return { ...rest, review, job, seconds }
}
