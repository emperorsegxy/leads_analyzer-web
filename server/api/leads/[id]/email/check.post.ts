export default defineMemberHandler('edit', ({ event, backend, me }) => backend.checkEmail(leadId(event), me.member))
