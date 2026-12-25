/** Sends the run when someone opens it, then again each time it changes. */
export default defineMemberHandler('see', ({ event, backend }) => {
  const stop = new AbortController()
  return eventStream(backend.watchRun(leadId(event), stop.signal), stop)
})
