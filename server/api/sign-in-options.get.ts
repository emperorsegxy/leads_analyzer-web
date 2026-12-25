import { defineHandler } from 'nuxt/server'

/** Public: only what the login page needs, before anyone has signed in. */
export default defineHandler(async () => {
  const backend = useBackend()
  const [{ providers }, { name, domain }] = await Promise.all([backend.signInSettings(), backend.workspace()])
  return { providers, workspace: { name, domain } }
})
