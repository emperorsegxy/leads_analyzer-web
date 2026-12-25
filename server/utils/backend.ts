import { createError, useRuntimeConfig } from 'nuxt/server'
import type { Dashboard, Invite, InviteInput, Lead, Mailbox, MailboxProvider, MailboxTokens, Me, Member, Role, Service, SignInSettings, Team, TeamInput } from '#shared/contract'

/** The one seam between this app and your layer in front of the engine. */
export interface Backend {
  me(memberId: string): Promise<Me | null>
  memberByEmail(email: string): Promise<Member | null>
  /** Turns a pending invite into a member. Null when there is no invite. */
  acceptInvite(email: string, name: string): Promise<Member | null>
  /** Adds someone from the work domain when the workspace isn't invite-only. */
  addMember(email: string, name: string): Promise<Member>

  dashboard(teamId: string): Promise<Dashboard>
  leads(): Promise<Lead[]>
  services(): Promise<Service[]>

  members(): Promise<Member[]>
  setRole(memberId: string, role: Role): Promise<Member>
  invites(): Promise<Invite[]>
  invite(input: InviteInput): Promise<Invite>

  teams(): Promise<Team[]>
  createTeam(input: TeamInput): Promise<Team>
  updateTeam(id: string, input: TeamInput): Promise<Team>
  deleteTeam(id: string): Promise<void>

  signInSettings(): Promise<SignInSettings>
  saveSignInSettings(settings: SignInSettings): Promise<SignInSettings>
  workspace(): Promise<{ name: string, domain: string }>

  connectMailbox(memberId: string, input: { provider: MailboxProvider, email: string, tracksReplies: boolean, tokens: MailboxTokens | null }): Promise<Mailbox>
  disconnectMailbox(memberId: string): Promise<void>
}

/** A rule the person can act on. The message is shown to them as written. */
export class RuleError extends Error {
  constructor(message: string, readonly status = 409) {
    super(message)
  }
}

let sample: Backend | undefined

export function useBackend(): Backend {
  const config = useRuntimeConfig()
  if (config.apiBase) return createHttpBackend(config.apiBase, config.apiToken)
  if (config.public.sampleMode) return (sample ??= createSampleBackend())
  throw createError({ status: 503, message: 'No backend is set up. Add NUXT_API_BASE.' })
}
