import { getRouterParam } from 'nuxt/server'
import { roleSchema } from '#shared/contract'

export default defineMemberHandler('manage', async ({ event, backend }) => {
  const { role } = await readInput(event, roleSchema)
  return backend.setRole(getRouterParam(event, 'id')!, role)
})
