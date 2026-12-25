export default defineOAuthOktaEventHandler({
  config: { scope: ['openid', 'email', 'profile'] },
  onSuccess: (event, { user }) => finishSignIn(event, { provider: 'okta', email: String(user.email ?? ''), name: String(user.name ?? user.email ?? ''), emailVerified: user.email_verified === true }),
  onError: event => refuseSignIn(event, 'failed'),
})
