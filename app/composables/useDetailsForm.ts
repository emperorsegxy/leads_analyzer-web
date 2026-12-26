import type { LeadDetails } from '#shared/contract'
import { leadDetailsSchema } from '#shared/contract'
import { addressConcern } from '#shared/address'

/** The company and contact fields, with what's wrong and what's worth a second look. */
export function useDetailsForm(start: LeadDetails) {
  const form = reactive({ ...start })
  const tried = ref(false)
  const result = computed(() => leadDetailsSchema.safeParse(form))
  const errors = computed(() => {
    const found: Partial<Record<DetailName, string>> = {}
    if (tried.value) for (const issue of result.value.error?.issues ?? []) found[issue.path[0] as DetailName] ??= issue.message
    return found
  })
  /** Worth knowing before paying for research, but not a reason to stop. */
  const hints = computed(() => ({ contactEmail: addressConcern(form.contactEmail, form.website, form.contactName, form.company) }) as Partial<Record<DetailName, string | null>>)
  /** The details, or null after moving to the first field that needs fixing. */
  async function check(): Promise<LeadDetails | null> {
    tried.value = true
    if (result.value.success) return result.value.data
    await nextTick()
    document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
    return null
  }
  return { form, result, errors, hints, check }
}

/** What someone typed for a person we already have, carried over to that lead. */
export const useTypedDetails = () => useState<LeadDetails | null>('typed-details', () => null)
