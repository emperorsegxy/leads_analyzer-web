import { teamInputSchema } from '#shared/contract'

export default defineMemberHandler('manage', async ({ event, backend }) => backend.createTeam(await readInput(event, teamInputSchema)))
