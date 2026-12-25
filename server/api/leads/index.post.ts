import { leadInputSchema } from '#shared/contract'

export default defineMemberHandler('research', async ({ event, backend, me }) => backend.startLead(await readInput(event, leadInputSchema), me.member))
