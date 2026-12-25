import { rerunSchema } from '#shared/contract'

export default defineMemberHandler('research', async ({ event, backend }) => backend.rerun(leadId(event), (await readInput(event, rerunSchema)).passMark))
