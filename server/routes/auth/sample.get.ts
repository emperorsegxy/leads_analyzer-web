import { createError, defineHandler, getValidatedQuery, useRuntimeConfig } from 'nuxt/server'
import { z } from 'zod'
import { PROVIDERS } from '#shared/contract'

/** One-click sign-in for the sample data. Google opens someone in two teams, the others someone in one. */
export default defineHandler(async (event) => {
  const config = useRuntimeConfig()
  if (!config.public.sampleMode || config.apiBase) throw createError({ status: 404 })
  const { provider } = await getValidatedQuery(event, z.object({ provider: z.enum(PROVIDERS) }))
  const person = provider === 'google' ? { email: 'tobi@3gs.network', name: 'Tobi Adeyemi' } : { email: 'chidi@3gs.network', name: 'Chidi Nwosu' }
  return finishSignIn(event, { ...person, provider, emailVerified: true })
})
