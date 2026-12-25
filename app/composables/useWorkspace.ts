import type { Permission } from '#shared/contract'
import { can } from '#shared/contract'

/** Who is signed in, their teams, and the team they're working with now. Pages await `ready` before asking for anything that depends on it. */
export function useWorkspace() {
  const request = useFetch('/api/me', { key: 'me' })
  const { data: me, refresh } = request
  const chosen = useCookie('team', { sameSite: 'lax', maxAge: 60 * 60 * 24 * 365 })
  const team = computed(() => me.value?.teams.find(t => t.id === chosen.value) ?? me.value?.teams[0] ?? null)
  const allowed = (permission: Permission) => !!me.value && can(me.value.member.role, permission)
  return { ready: request, me, refresh, team, allowed, chooseTeam: (id: string) => { chosen.value = id } }
}
