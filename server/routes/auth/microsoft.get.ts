import { createError, defineHandler, useRuntimeConfig } from 'nuxt/server'

const handler = defineOAuthMicrosoftEventHandler({
  config: { scope: ['User.Read'], authorizationParams: { prompt: 'select_account' } },
  onSuccess: (event, { user }) => finishSignIn(event, { provider: 'microsoft', email: user.mail ?? user.userPrincipalName, name: user.displayName, emailVerified: true }),
  onError: event => refuseSignIn(event, 'failed'),
})

export default defineHandler((event) => {
  // Emails are only trustworthy from your own tenant. A shared tenant lets any Microsoft account claim any address.
  const { tenant } = useRuntimeConfig().oauth.microsoft
  if (['common', 'organizations', 'consumers'].includes(tenant ?? '')) throw createError({ status: 500, message: 'Set NUXT_OAUTH_MICROSOFT_TENANT to your own tenant ID.' })
  return handler(event)
})
