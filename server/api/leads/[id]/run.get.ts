export default defineMemberHandler('see', async ({ event, backend }) => found(await backend.run(leadId(event))))
