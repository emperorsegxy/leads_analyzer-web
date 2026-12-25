import { signInSettingsSchema } from '#shared/contract'

export default defineMemberHandler('signIn', async ({ event, backend }) => backend.saveSignInSettings(await readInput(event, signInSettingsSchema)))
