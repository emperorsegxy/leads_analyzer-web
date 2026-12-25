import { sendSchema } from '#shared/contract'

export default defineMemberHandler('send', async ({ event, backend, me }) => {
  const { confirmed } = await readInput(event, sendSchema)
  if (!me.mailbox) throw new RuleError('Connect your mailbox first.')
  return backend.sendEmail(leadId(event), confirmed, me.member)
})
