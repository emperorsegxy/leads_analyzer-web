import { feedbackSchema } from '#shared/contract'

export default defineMemberHandler('edit', async ({ event, backend, me }) => backend.judgeCheck(leadId(event), await readInput(event, feedbackSchema), me.member))
