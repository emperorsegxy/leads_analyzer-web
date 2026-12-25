import { getQuery } from 'nuxt/server'

export default defineMemberHandler('see', async ({ event, backend, me }) => {
  const wanted = getQuery(event).team
  const team = me.teams.find(t => t.id === wanted) ?? me.teams[0]
  return backend.dashboard(team?.id ?? '')
})
