import { z } from 'zod'

/**
 * Everything the UI needs from the layer in front of the engine.
 * The sample backend and the real one both follow these shapes.
 */

export const COLORS = ['blue', 'violet', 'coral', 'amber', 'green', 'pink', 'cyan'] as const
export type Color = (typeof COLORS)[number]

export const TEAM_ICONS = ['eye', 'search', 'match', 'rank', 'spark', 'globe', 'flag', 'bag'] as const

/** The engine's seven steps, in order. Each one owns a colour across the whole app. */
export const STEPS = [
  { id: 'research', name: 'Research', color: 'blue' },
  { id: 'qualify', name: 'Qualify', color: 'violet' },
  { id: 'pains', name: 'Pains', color: 'coral' },
  { id: 'rank', name: 'Rank', color: 'amber' },
  { id: 'match', name: 'Match', color: 'green' },
  { id: 'write', name: 'Write', color: 'pink' },
  { id: 'check', name: 'Check', color: 'cyan' },
] as const

// ── Roles ────────────────────────────────────────────────────────────

export const ROLES = ['owner', 'admin', 'reviewer', 'researcher', 'viewer'] as const
export type Role = (typeof ROLES)[number]
/** Owner is handed over, never assigned from a list. */
export const ASSIGNABLE_ROLES = ['admin', 'reviewer', 'researcher', 'viewer'] as const
export const roleSchema = z.object({ role: z.enum(ASSIGNABLE_ROLES) })

export const PERMISSIONS = ['see', 'research', 'edit', 'send', 'manage', 'signIn'] as const
export type Permission = (typeof PERMISSIONS)[number]

const GRANTS: Record<Role, readonly Permission[]> = {
  owner: PERMISSIONS,
  admin: ['see', 'research', 'edit', 'send', 'manage'],
  reviewer: ['see', 'research', 'edit', 'send'],
  researcher: ['see', 'research'],
  viewer: ['see'],
}
export const can = (role: Role, permission: Permission) => GRANTS[role].includes(permission)

// ── Teams and people ─────────────────────────────────────────────────

export const teamInputSchema = z.object({
  name: z.string().trim().min(1, 'Give the team a name.').max(40, 'Keep the name under 40 characters.'),
  icon: z.enum(TEAM_ICONS),
  color: z.enum(COLORS),
  serviceIds: z.array(z.string()),
  memberIds: z.array(z.string()).min(1, 'Add at least one person.'),
})
export type TeamInput = z.infer<typeof teamInputSchema>
export interface Team extends TeamInput { id: string }

export interface Member {
  id: string
  name: string
  email: string
  role: Role
  color: Color
  online: boolean
  note: string
  /** Leads or emails handled on each of the last five working days. */
  week: number[]
}

export const inviteInputSchema = z.object({
  email: z.email('Enter a full email address.').trim().toLowerCase(),
  role: z.enum(ASSIGNABLE_ROLES),
})
export type InviteInput = z.infer<typeof inviteInputSchema>
export interface Invite extends InviteInput { id: string }

export interface Service { id: string, name: string }

// ── Signing in ───────────────────────────────────────────────────────

export const PROVIDERS = ['google', 'microsoft', 'okta'] as const
export type Provider = (typeof PROVIDERS)[number]

export const signInSettingsSchema = z.object({
  providers: z.array(z.enum(PROVIDERS)).min(1, 'Keep at least one way to sign in.'),
  workDomainOnly: z.boolean(),
  inviteOnly: z.boolean(),
})
export type SignInSettings = z.infer<typeof signInSettingsSchema>

export type SignInError = 'not-invited' | 'wrong-domain' | 'provider-off' | 'not-verified' | 'failed' | 'not-locked'

// ── Mailbox ──────────────────────────────────────────────────────────

/** Signing in never grants this. People connect their mailbox separately. */
export type MailboxProvider = Extract<Provider, 'google' | 'microsoft'>
export interface Mailbox { email: string, provider: MailboxProvider, tracksReplies: boolean }
export interface MailboxTokens { accessToken: string, refreshToken?: string, expiresIn?: number }

// ── Leads and dashboard ──────────────────────────────────────────────

export type LeadStatus = 'ready' | 'needs-edits' | 'running' | 'sent' | 'not-a-fit' | 'failed'

export interface Lead {
  id: string
  company: string
  contact: string
  /** Null until the lead has been scored. */
  score: number | null
  offer: string | null
  /** How many of the seven steps are finished. */
  stepsDone: number
  status: LeadStatus
  note: string
  ownerId: string
  teamId: string | null
  /** The same for everyone at one company, so their leads can be shown together. */
  companyKey: string
  /** How many times the agents have run for this lead. */
  runs: number
  /** None of our services fixes their main problem well. */
  weak?: boolean
}

export interface WaitingItem {
  leadId: string
  title: string
  company: string
  when: string
  kind: 'confirm' | 'clear' | 'failed'
  reason: string
}

export interface Dashboard {
  stats: { researched: number, running: number, waiting: number, sent: number, averageMinutes: number }
  funnel: { name: string, count: number, note: string }[]
  qualified: { count: number, scored: number }
  offers: { name: string, count: number }[]
  recent: Lead[]
  waiting: WaitingItem[]
}

export interface Me {
  member: Member
  workspace: { name: string, domain: string }
  teams: Team[]
  mailbox: Mailbox | null
}

// ── Starting a run ───────────────────────────────────────────────────

const optionalText = z.string().trim().max(200).default('')
export const passMarkSchema = z.number().int().min(30).max(90)
export const leadInputSchema = z.object({
  company: z.string().trim().min(1, 'Add the company name.').max(120),
  website: z.string().trim().min(1, 'Add their website.').max(300)
    .transform(v => /^https?:\/\//i.test(v) ? v : `https://${v}`)
    .refine(v => URL.canParse(v) && /\.[a-z]{2,}$/i.test(new URL(v).hostname), 'Enter a full website, like example.com.'),
  contactName: z.string().trim().min(1, 'Add the contact’s name.').max(120),
  contactTitle: z.string().trim().min(1, 'Add their job title.').max(120),
  contactEmail: z.email('Enter the contact’s full email address.').trim().toLowerCase(),
  industry: optionalText,
  location: optionalText,
  employees: optionalText,
  revenue: optionalText,
  notes: z.string().trim().max(2000).default(''),
  passMark: passMarkSchema,
})
export type LeadInput = z.output<typeof leadInputSchema>
export type LeadDraft = z.input<typeof leadInputSchema>
/** What we know about the company and the person before any research. */
export const leadDetailsSchema = leadInputSchema.omit({ passMark: true })
export type LeadDetails = z.output<typeof leadDetailsSchema>
/**
 * `start` is the step to run from. Steps before it are kept from an earlier run.
 * Corrected `details` have to start from Research, because they change what is looked up.
 * From Research, the last run's score, pains, ranking and offer are kept until something they
 * rest on changes. `fresh` works them out from scratch.
 */
export const rerunSchema = z.object({ passMark: passMarkSchema, start: z.enum(STEPS.map(s => s.id)).default('research'), details: leadDetailsSchema.optional(), fresh: z.boolean().optional() })
export type RerunInput = z.output<typeof rerunSchema>
/** The agents never use the address, so correcting it needs no new run. */
export const addressSchema = z.object({ email: leadInputSchema.shape.contactEmail })
export const websiteSchema = leadInputSchema.shape.website
/** Whether two spellings of a name are the same person. */
export const samePerson = (a: string, b: string) => tidy(a) === tidy(b)
const tidy = (name: string) => name.trim().replace(/\s+/g, ' ').toLowerCase()

// ── A run and what each step found ───────────────────────────────────

export type StepId = (typeof STEPS)[number]['id']
export interface AgentProgress { role: string, activity: string, state: 'waiting' | 'working' | 'done' }
export interface StepProgress {
  id: StepId
  state: 'waiting' | 'working' | 'done'
  agents: AgentProgress[]
  /** Shown under the step: "83 of 100". */
  result: string | null
  /** One line for the running list of findings. */
  finding: string | null
  seconds: number | null
  /** Carried over from an earlier run, not run again. */
  reused: boolean
}
/** A step this lead can be run from, because everything before it is saved. */
export interface StartingPoint {
  step: StepId
  /** When the step before it finished. */
  foundAt: string | null
  /** Steps after scoring need a pass mark no higher than this. */
  score: number | null
}

/** `date` is a day, or just a month when that is all that is known. */
/** `written` means the date is when an article came out, not when the thing in it happened. */
export interface Signal { date: string, text: string, source: string, url: string | null, kind: 'news' | 'launch' | 'hire' | 'post', written?: boolean }
/** News that may be about another company with the same name. No later step used it. */
export interface SetAside { text: string, source: string, url: string | null }
/** Earlier news that was opened again. `confirmedDate` is the date on the page now. */
export interface RecheckKept { url: string, claim: string, confirmedDate?: string, confirmed_date?: string, status?: string }
/** Earlier news that did not hold. `reason` is one of: expired, page wouldn't open, not about them, not found, not supported, date unclear. */
export interface RecheckGone { url: string, claim: string, reason: string, detail?: string }
export interface Recheck { kept: RecheckKept[], gone: RecheckGone[] }
/** What research found that the last run didn't have. `state` is same, changed, rules or first. */
export interface Compared { state: string, new: string[], /** News an earlier run knew, that the last one couldn't open or didn't find. Missing on older saved runs. */ back?: string[], gone: string[], facts: string[] }
export interface Fact { label: string, value: string, state: 'sourced' | 'unverified' | 'disputed' | 'missing', source: string | null, kind: 'place' | 'age' | 'people' | 'money' }
export interface Pain { id: string, name: string, cost: string, evidence: 'observed' | 'inferred' }
export interface RankedPain { painId: string, impact: number, fit: number, priority: number, services: string[], urgency?: number | null }
/** `painId` is the pain it treats, when that's known. */
export interface ServiceMatch { name: string, fit: number, impact: number, why: string, painId?: string | null }
export interface Draft { number: number, subject: string, opening: string, kept: boolean, note: string }
/** `note` says why a check couldn't be judged. It isn't a miss, so the email can still go. */
export interface Check { id: string, name: string, question: string, score: number, passed: boolean, note?: string | null, /** Why it was missed. Missing when it passed. */ why?: string | null }

export interface StepResults {
  research: { headline: string, signals: Signal[], facts: Fact[], conflicts: { title: string, detail: string }[], setAside?: SetAside[], /** Searches or pages that didn't work, so something may be missing. */ problems?: string[], /** Earlier news opened again on this run. Missing on a first run and on older saved runs. */ recheck?: Recheck, /** How this run compares with the last one. Missing on older saved runs. */ compared?: Compared | null }
  qualify: { total: number, summary: string, criteria: { id: string, name: string, score: number, why: string }[] }
  pains: { items: Pain[] }
  /** `note` says why this pain leads, when the priorities alone don't. */
  rank: { leadPainId: string, items: RankedPain[], note?: string | null }
  /** `note` says why this service was picked, when another scored higher or a person chose it. */
  match: { painId: string, best: ServiceMatch, others: ServiceMatch[], avoided: string[], avoidedWhy: string, note?: string | null, /** How well our best service fixes the main problem, out of 10. */ fixes?: number | null }
  write: { drafts: Draft[] }
  check: { drafts: { number: number, checks: Check[] }[] }
}

/** One line of a lead's history. */
export interface RunSummary {
  id: string
  state: Run['state']
  startedAt: string
  seconds: number
  /** Who it was about. Details can be corrected between runs. */
  contact: string
  email: string
  passMark: number
  start: StepId
  score: number | null
  offer: string | null
}

export interface Run {
  id: string
  lead: Lead
  details: LeadDetails
  contact: { name: string, title: string, email: string }
  /** `queued` means it's starting, unless `inLine` is set. */
  state: 'queued' | 'running' | 'stopped' | 'finished' | 'failed'
  /** Other runs are using every worker, so it waits for one to finish. */
  inLine?: boolean
  /** Why it failed, in words a person can act on. */
  problem: string | null
  passMark: number
  /** Seconds so far, or in total once it has ended. */
  seconds: number
  steps: StepProgress[]
  results: Partial<StepResults>
  /** Where it can be run from again. Empty while it is running. */
  startingPoints: StartingPoint[]
  /** True when the content is invented rather than researched. */
  sample: boolean
}

// ── The email ────────────────────────────────────────────────────────

export interface TrailItem { kind: 'pain' | 'signal' | 'source' | 'service' | 'ask' | 'yours', text: string }
export interface EmailLine {
  id: string
  text: string
  /** Lines with the same paragraph number sit together. */
  paragraph: number
  trail: TrailItem[]
}
/** A check on the email someone is reading, for them to agree or disagree with. */
export interface JudgedCheck extends Check {
  why: string
  /** A fixed rule in the code decided this, against what the checker said. */
  overruled: boolean
  /** What the person reading said about it. */
  feedback: { agrees: boolean, reason: string } | null
}
/** A check or a rewrite that's under way. */
export interface EmailJob {
  /** `service` is a new email around another service from the shortlist. */
  kind: 'check' | 'rewrite' | 'service'
  /** `queued` means it's starting, unless `inLine` is set. */
  state: 'queued' | 'running'
  inLine?: boolean
  step: 'write' | 'check'
  /** Which new draft it's on, from 1. */
  draft: number
  agents: AgentProgress[]
  seconds: number
}
export interface Review {
  leadId: string
  company: string
  to: { name: string, email: string }
  subject: string
  greeting: string
  lines: EmailLine[]
  signOff: string[]
  /** Things only a person can confirm before it goes. */
  confirmations: { id: string, title: string, detail: string }[]
  /** `stale` once someone edits the email; it has to be checked again before sending. */
  checks: 'passed' | 'failed' | 'stale'
  failedChecks: string[]
  passedChecks?: number
  totalChecks?: number
  /** Checks nobody could judge, such as timing when research found no dated news. */
  leftOutChecks?: string[]
  /** The draft that was checked, and each of its checks. Empty once the email is edited. */
  draft?: number | null
  judged?: JudgedCheck[]
  /** Research found no dated news, so the email gives no reason for writing now. */
  noDatedReason?: boolean
  /** Said when none of our services fixes their main problem well. */
  weak?: string | null
  /** While this is set the email can't be changed or sent. */
  job: EmailJob | null
  /** Why the last check or rewrite failed. */
  problem: string | null
  sentAt: string | null
  sample: boolean
}

/** Lines that are left out are removed from the email. */
export const emailEditSchema = z.object({
  subject: z.string().trim().min(1, 'Add a subject.').max(200),
  lines: z.array(z.object({ id: z.string(), text: z.string().trim().min(1, 'A line can’t be empty.').max(1000) })).min(1),
})
export type EmailEdit = z.infer<typeof emailEditSchema>
export const rewriteSchema = z.object({ note: z.string().trim().min(1, 'Say what to change.').max(500) })
/** With no answer, the person's earlier one is taken back. */
export const feedbackSchema = z.object({ draft: z.number().int(), check: z.string().min(1).max(40), agrees: z.boolean().nullable(), reason: z.string().trim().max(500, 'Keep it under 500 characters.').default('') })
export type FeedbackInput = z.output<typeof feedbackSchema>
export const serviceSchema = z.object({ name: z.string().trim().min(1).max(200) })
export const sendSchema = z.object({ confirmed: z.array(z.string()) })
