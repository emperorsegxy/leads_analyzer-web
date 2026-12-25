/** Sends the email when someone connects, then again as a check or a rewrite moves on. */
export default defineMemberHandler('see', ({ event, backend, me }) => {
  const stop = new AbortController()
  return eventStream(backend.watchReview(leadId(event), me.member, stop.signal), stop)
})
