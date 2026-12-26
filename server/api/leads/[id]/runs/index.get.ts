export default defineMemberHandler('see', ({ event, backend }) => backend.history(leadId(event)))
