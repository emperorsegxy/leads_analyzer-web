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

export type SignInError = 'not-invited' | 'wrong-domain' | 'provider-off' | 'not-verified' | 'failed'

// ── Mailbox ──────────────────────────────────────────────────────────

/** Signing in never grants this. People connect their mailbox separately. */
export type MailboxProvider = Extract<Provider, 'google' | 'microsoft'>
export interface Mailbox { email: string, provider: MailboxProvider, tracksReplies: boolean }
export interface MailboxTokens { accessToken: string, refreshToken?: string, expiresIn?: number }

// ── Leads and dashboard ──────────────────────────────────────────────

export type LeadStatus = 'ready' | 'needs-edits' | 'running' | 'sent' | 'not-a-fit'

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
