export default defineMemberHandler('see', async ({ event, backend, me }) => found(await backend.review(leadId(event), me.member), 'There’s no email to review yet.'))
