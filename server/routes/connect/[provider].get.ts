import type { RequestEvent } from 'nuxt/server'
import { createError, defineHandler, getCookie, getQuery, getRouterParam, sendRedirect, setCookie, useRuntimeConfig } from 'nuxt/server'
import type { MailboxProvider, MailboxTokens } from '#shared/contract'
import { can } from '#shared/contract'

const SEND = { google: 'https://www.googleapis.com/auth/gmail.send', microsoft: 'Mail.Send' }
const READ = { google: 'https://www.googleapis.com/auth/gmail.readonly', microsoft: 'Mail.Read' }
const REPLIES_COOKIE = 'connect-replies'
const BACK_COOKIE = 'connect-back'
/** Only pages that ask people to connect, so the address can't send anyone elsewhere. */
const BACK_PAGES = /^\/leads\/[\w-]+\/review$/

/** Asks for permission to send, separately from signing in. Reading replies is a further, optional step. */
export default defineHandler(async (event) => {
  const { user } = await requireUserSession(event)
  const provider = getRouterParam(event, 'provider')
  if (provider !== 'google' && provider !== 'microsoft') throw createError({ status: 404 })

  const backend = useBackend()
  const me = await backend.me(user.id)
  if (!me || !can(me.member.role, 'send')) throw createError({ status: 403, message: 'Your role doesn’t allow sending.' })

  const query = getQuery(event)
  const returning = 'code' in query || 'error' in query
  if (!returning) {
    const options = { httpOnly: true, sameSite: 'lax', secure: !import.meta.dev, maxAge: 600, path: '/connect' } as const
    setCookie(event, REPLIES_COOKIE, query.replies === '1' ? '1' : '0', options)
    setCookie(event, BACK_COOKIE, String(query.back ?? ''), options)
  }
  const tracksReplies = (returning ? getCookie(event, REPLIES_COOKIE) : query.replies) === '1'

  const wanted = String((returning ? getCookie(event, BACK_COOKIE) : query.back) ?? '')
  const back = BACK_PAGES.test(wanted) ? wanted : '/team'

  const finish = async (event: RequestEvent, email: string, tokens: MailboxTokens | null) => {
    // Emails must go out as the person who approved them.
    if (email.toLowerCase() !== me.member.email) return sendRedirect(event, `${back}?mailbox=mismatch`)
    await backend.connectMailbox(me.member.id, { provider, email: me.member.email, tracksReplies, tokens })
    return sendRedirect(event, `${back}?mailbox=connected`)
  }
  const failed = (event: RequestEvent) => sendRedirect(event, `${back}?mailbox=failed`)
  const config = useRuntimeConfig()
  if (config.public.sampleMode && !config.apiBase) return finish(event, me.member.email, null)

  const scopes = [SEND[provider as MailboxProvider], ...(tracksReplies ? [READ[provider as MailboxProvider]] : [])]
  const toTokens = (t: { access_token: string, refresh_token?: string, expires_in?: number }): MailboxTokens => ({ accessToken: t.access_token, refreshToken: t.refresh_token, expiresIn: t.expires_in })

  if (provider === 'google') {
    return defineOAuthGoogleEventHandler({
      config: { scope: ['openid', 'email', ...scopes], authorizationParams: { access_type: 'offline', prompt: 'consent', login_hint: me.member.email } },
      onSuccess: (event, { user, tokens }) => finish(event, user.email, toTokens(tokens)),
      onError: failed,
    })(event)
  }
  return defineOAuthMicrosoftEventHandler({
    config: { scope: ['User.Read', 'offline_access', ...scopes], authorizationParams: { login_hint: me.member.email } },
    onSuccess: (event, { user, tokens }) => finish(event, user.mail ?? user.userPrincipalName, toTokens(tokens)),
    onError: failed,
  })(event)
})
