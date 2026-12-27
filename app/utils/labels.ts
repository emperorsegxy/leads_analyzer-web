import type { Color, LeadStatus, Permission, Provider, Role, StepId } from '#shared/contract'
import { STEPS } from '#shared/contract'
import type { IconName } from './icons'

export const roleLabels: Record<Role, { name: string, color: Color | 'grey', can: string }> = {
  owner: { name: 'Owner', color: 'coral', can: 'Can do everything.' },
  admin: { name: 'Admin', color: 'blue', can: 'Runs teams and people. Can’t change how people sign in.' },
  reviewer: { name: 'Reviewer', color: 'green', can: 'Checks emails and sends them.' },
  researcher: { name: 'Researcher', color: 'amber', can: 'Finds leads and starts runs. Can’t send.' },
  viewer: { name: 'Viewer', color: 'grey', can: 'Can look, but not change anything.' },
}

export const permissionLabels: Record<Permission, { name: string, icon: IconName, color: Color }> = {
  see: { name: 'See leads and results', icon: 'eye', color: 'blue' },
  research: { name: 'Start new research', icon: 'play', color: 'violet' },
  edit: { name: 'Edit emails', icon: 'write', color: 'pink' },
  send: { name: 'Send emails', icon: 'plane', color: 'green' },
  manage: { name: 'Set up teams, people and roles', icon: 'people', color: 'amber' },
  signIn: { name: 'Change how people sign in', icon: 'key', color: 'coral' },
}

// Swap these stand-in icons for each company's official button artwork before launch.
export const providerLabels: Record<Provider, { name: string, note: string, icon: IconName, color: Color }> = {
  google: { name: 'Google Workspace', note: 'Gmail and Calendar accounts', icon: 'mail', color: 'coral' },
  microsoft: { name: 'Microsoft 365', note: 'Outlook and Teams accounts', icon: 'calendar', color: 'blue' },
  okta: { name: 'Okta', note: 'Company single sign-on', icon: 'key', color: 'violet' },
}

export const statusLabels: Record<LeadStatus, { name: string, color: Color | 'grey' }> = {
  'ready': { name: 'Email ready', color: 'green' },
  'needs-edits': { name: 'Needs edits', color: 'coral' },
  'running': { name: 'Running', color: 'blue' },
  'sent': { name: 'Sent', color: 'grey' },
  'not-a-fit': { name: 'Not a fit', color: 'amber' },
  'failed': { name: 'Didn’t finish', color: 'coral' },
}

export const initials = (name: string) => name.split(/\s+/).filter(w => /^\p{L}/u.test(w)).slice(0, 2).map(w => w[0]!.toUpperCase()).join('') || '?'
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
/** The message our own API wrote for people, or a plain fallback. */
export const errorText = (error: unknown) => (error as { data?: { message?: string } })?.data?.message || 'That didn’t work. Check your connection and try again.'

export function clock(seconds: number) {
  const minutes = Math.floor(seconds / 60)
  return minutes ? `${minutes} min ${seconds % 60} s` : `${seconds} s`
}
/** Rough times from real runs. Writing and checking vary most, as drafts go back and forth. */
const STEP_MINUTES: Record<StepId, number> = { research: 8, qualify: 1, pains: 2, rank: 1, match: 1, write: 3, check: 2 }
export const minutesFrom = (start: StepId) => STEPS.slice(STEPS.findIndex(s => s.id === start)).reduce((sum, s) => sum + STEP_MINUTES[s.id], 0)
export const shortTime = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })
/** Some news only has a month, such as "2026-12" or "2026-11-01 to 2026-11-30". */
export function longDate(iso: string) {
  const range = iso.trim().match(/^(\d{4})-(\d{2})-01 to \1-\2-(\d{2})$/)
  if (range) {
    const year = Number(range[1]), month = Number(range[2]), last = new Date(Date.UTC(year, month, 0)).getUTCDate()
    if (Number(range[3]) === last) return new Date(`${range[1]}-${range[2]}-01T12:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })
  }
  const monthOnly = iso.length === 7
  return new Date(`${monthOnly ? `${iso}-01` : iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString('en-GB', { day: monthOnly ? undefined : 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
}
/** What to say when someone comes back from connecting their mailbox. */
export const mailboxNews: Record<string, string> = { connected: 'Mailbox connected', mismatch: 'Connect the mailbox you sign in with.', failed: 'The mailbox didn’t connect. Try again.' }
