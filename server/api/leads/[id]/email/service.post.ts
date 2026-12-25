import { serviceSchema } from '#shared/contract'

export default defineMemberHandler('edit', async ({ event, backend, me }) => backend.leadWithService(leadId(event), (await readInput(event, serviceSchema)).name, me.member))
