import { inviteInputSchema } from '#shared/contract'

export default defineMemberHandler('manage', async ({ event, backend }) => backend.invite(await readInput(event, inviteInputSchema)))
