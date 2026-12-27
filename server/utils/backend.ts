import { createError, useRuntimeConfig } from 'nuxt/server'
import type { Dashboard, EmailEdit, FeedbackInput, Invite, InviteInput, Lead, LeadInput, Mailbox, MailboxProvider, MailboxTokens, Me, Member, RerunInput, Review, Role, Run, RunSummary, Service, SignInSettings, Team, TeamInput } from '#shared/contract'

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
  /** Everyone we already have at the company with this website. */
  sameCompany(website: string): Promise<Lead[]>

  /** Creates the lead and starts its first run. Must refuse someone we already have. */
  startLead(input: LeadInput, owner: Member): Promise<Lead>
  run(leadId: string): Promise<Run | null>
  /** The run now, then again each time it changes, until it ends or `signal` stops it. */
  watchRun(leadId: string, signal: AbortSignal): AsyncIterable<Run>
  /** Starts a new run, from a step or with corrected details. The earlier ones are kept. */
  rerun(leadId: string, input: RerunInput): Promise<Run>
  /** Every run of the lead, newest first. */
  history(leadId: string): Promise<RunSummary[]>
  /** An earlier run as it was, to read. */
  earlierRun(leadId: string, runId: string): Promise<Run | null>
  correctAddress(leadId: string, email: string): Promise<Lead>

  /** Null until a run has finished. */
  review(leadId: string, reader: Member): Promise<Review | null>
  saveEmail(leadId: string, edit: EmailEdit, editor: Member): Promise<Review>
  /** Starts checking the wording as it is. Watch the review to see how it goes. */
  checkEmail(leadId: string, editor: Member): Promise<Review>
  /** Starts a new draft that follows the note. Watch the review to see how it goes. */
  rewriteEmail(leadId: string, note: string, editor: Member): Promise<Review>
  /** Starts a new email that leads with another service from the shortlist. Watch the review to see how it goes. */
  leadWithService(leadId: string, name: string, editor: Member): Promise<Review>
  /** Keeps whether someone agrees with a check, to improve the agents. Changes nothing about the email. */
  judgeCheck(leadId: string, input: FeedbackInput, reader: Member): Promise<Review>
  /** The email now, then again each time a check or a rewrite moves on, until it's done or `signal` stops it. */
  watchReview(leadId: string, reader: Member, signal: AbortSignal): AsyncIterable<Review>
  /** Must refuse unless the email passed its checks, hasn't been sent, and every confirmation is ticked. */
  sendEmail(leadId: string, confirmed: string[], sender: Member): Promise<Review>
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
  const { apiBase, apiToken } = useRuntimeConfig()
  const api = apiBase ? createHttpBackend(apiBase, apiToken) : null
  if (!usesSamplePeople()) {
    if (api) return api
    throw createError({ status: 503, message: 'No backend is set up. Add NUXT_API_BASE.' })
  }
  sample ??= createSampleBackend()
  if (!api) return sample
  const { dashboard, leads, sameCompany, startLead, run, watchRun, rerun, history, earlierRun, correctAddress, review, saveEmail, checkEmail, rewriteEmail, leadWithService, judgeCheck, watchReview, sendEmail } = api
  return { ...sample, dashboard, leads, sameCompany, startLead, run, watchRun, rerun, history, earlierRun, correctAddress, review, saveEmail, checkEmail, rewriteEmail, leadWithService, judgeCheck, watchReview, sendEmail }
}

/** True for sample data, and while the API only covers leads. A live site needs it turned on, and must be locked: see `lockedSite.ts`. */
export function usesSamplePeople(): boolean {
  const { apiBase, apiCovers, public: { sampleMode } } = useRuntimeConfig()
  return sampleMode && (!apiBase || apiCovers === 'leads')
}
