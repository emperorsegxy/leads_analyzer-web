export default defineMemberHandler('see', async ({ backend, me }) => {
  await backend.disconnectMailbox(me.member.id)
  return { ok: true }
})
