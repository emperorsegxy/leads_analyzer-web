import { getRouterParam } from 'nuxt/server'
import { teamInputSchema } from '#shared/contract'

export default defineMemberHandler('manage', async ({ event, backend }) => backend.updateTeam(getRouterParam(event, 'id')!, await readInput(event, teamInputSchema)))
