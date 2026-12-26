import { addressSchema } from '#shared/contract'

export default defineMemberHandler('research', async ({ event, backend }) => backend.correctAddress(leadId(event), (await readInput(event, addressSchema)).email))
