export default defineOAuthGoogleEventHandler({
  config: { scope: ['openid', 'email', 'profile'], authorizationParams: { prompt: 'select_account' } },
  onSuccess: (event, { user }) => finishSignIn(event, { provider: 'google', email: user.email, name: user.name, emailVerified: user.email_verified === true }),
  onError: event => refuseSignIn(event, 'failed'),
})
