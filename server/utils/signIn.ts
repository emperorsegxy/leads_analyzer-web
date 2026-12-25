import type { RequestEvent } from 'nuxt/server'
import { sendRedirect } from 'nuxt/server'
import type { Provider, SignInError } from '#shared/contract'

interface Identity { provider: Provider, email: string, name: string, emailVerified: boolean }

export const refuseSignIn = (event: RequestEvent, reason: SignInError) => sendRedirect(event, `/login?error=${reason}`)

/** Shared by every provider once it has told us who the person is. */
export async function finishSignIn(event: RequestEvent, identity: Identity) {
  const backend = useBackend()
  const email = identity.email.trim().toLowerCase()
  const [settings, workspace] = await Promise.all([backend.signInSettings(), backend.workspace()])

  if (!settings.providers.includes(identity.provider)) return refuseSignIn(event, 'provider-off')
  if (!email || !identity.emailVerified) return refuseSignIn(event, 'not-verified')
  const atWork = email.endsWith(`@${workspace.domain}`)
  if (settings.workDomainOnly && !atWork) return refuseSignIn(event, 'wrong-domain')

  const member = await backend.memberByEmail(email)
    ?? await backend.acceptInvite(email, identity.name)
    ?? (!settings.inviteOnly && atWork ? await backend.addMember(email, identity.name) : null)
  if (!member) return refuseSignIn(event, 'not-invited')

  await replaceUserSession(event, { user: { id: member.id, email }, provider: identity.provider })
  const me = await backend.me(member.id)
  return sendRedirect(event, (me?.teams.length ?? 0) > 1 ? '/pick-team' : '/')
}
