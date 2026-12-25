import { getRouterParam } from 'nuxt/server'

export default defineMemberHandler('manage', async ({ event, backend }) => {
  await backend.deleteTeam(getRouterParam(event, 'id')!)
  return { ok: true }
})
