import { getRouterParam } from 'nuxt/server'

export default defineMemberHandler('see', async ({ event, backend }) => found(await backend.earlierRun(leadId(event), getRouterParam(event, 'run')!), 'That run no longer exists.'))
