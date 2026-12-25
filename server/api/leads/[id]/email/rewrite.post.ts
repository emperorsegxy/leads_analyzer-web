import { rewriteSchema } from '#shared/contract'

export default defineMemberHandler('edit', async ({ event, backend }) => backend.rewriteEmail(leadId(event), (await readInput(event, rewriteSchema)).note))
