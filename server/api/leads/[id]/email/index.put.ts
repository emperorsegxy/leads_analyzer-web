import { emailEditSchema } from '#shared/contract'

export default defineMemberHandler('edit', async ({ event, backend, me }) => backend.saveEmail(leadId(event), await readInput(event, emailEditSchema), me.member))
