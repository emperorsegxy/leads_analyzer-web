import type { Invite, LeadInput, Mailbox, Member, Run, Service, SignInSettings, Team } from '#shared/contract'

// Invented companies and people. Service names come from the 3GS catalogue.

const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-')

const LINES = [
  ['Google My Name', 'Authority Builder', 'LinkedIn Growth Engine', 'Content Command Centre', 'Brand Launchpad', 'Reputation Shield', 'Creator Connect'],
  ['Prospect Intelligence', 'Market Mapper', 'Competitor Radar', 'Partner Finder', 'Customer Discovery Lab', 'Expansion Blueprint', 'Commercial Due Diligence', 'Fintech Market Access'],
  ['Growth Partner', 'Market Entry Partner', 'Partnership Accelerator', 'Revenue Engine', 'Merchant Growth Program', 'Investor Readiness Program', 'Fractional CGO'],
] as const

/** A stored lead. Its status, score and progress come from its run. */
export interface LeadRecord {
  id: string
  input: LeadInput
  ownerId: string
  score: number
  offer: string | null
  /** Milliseconds. Null means the run waits for someone to open it. */
  startedAt: number | null
  /** Steps that were already finished when the clock started. */
  head: number
  /** Steps kept from the run before, when someone ran it again part of the way through. */
  reused?: number
  /** Real step times, for runs that finished before the sample began. */
  seconds: number[] | null
  rewrites: string[]
  /** New wording by line id. Null means the line was removed. */
  edits: Record<string, string | null>
  subject?: string
  /** The service someone chose in place of the one it was matched with. */
  choice?: string
  job?: { kind: 'check' | 'rewrite' | 'service', startedAt: number, note: string } | null
  checks: 'passed' | 'failed' | 'stale'
  sentAt: string | null
  /** What people said about the checks, by `draft/check/member`. */
  feedback?: Record<string, { agrees: boolean, reason: string }>
  isNew: boolean
  /** Earlier runs, oldest first, as they looked when the next one began. */
  past?: { run: Run, startedAt: string }[]
}

export interface SampleData {
  workspace: { name: string, domain: string }
  services: Service[]
  members: Member[]
  teams: Team[]
  invites: Invite[]
  signIn: SignInSettings
  mailboxes: Record<string, Mailbox>
  leads: LeadRecord[]
}

export const createSampleData = (): SampleData => ({
  workspace: { name: '3GS Network', domain: '3gs.network' },
  services: LINES.flat().map(name => ({ id: slug(name), name: `${name}™` })),
  members: [
    { id: 'tobi', name: 'Tobi Adeyemi', email: 'tobi@3gs.network', role: 'owner', color: 'pink', online: true, note: '4 to review', week: [3, 5, 4, 6, 7] },
    { id: 'ife', name: 'Ife Balogun', email: 'ife@3gs.network', role: 'admin', color: 'violet', online: true, note: '9 leads this week', week: [5, 4, 7, 6, 5] },
    { id: 'chidi', name: 'Chidi Nwosu', email: 'chidi@3gs.network', role: 'reviewer', color: 'blue', online: true, note: '3 emails sent', week: [2, 4, 3, 5, 6] },
    { id: 'zainab', name: 'Zainab Yusuf', email: 'zainab@3gs.network', role: 'researcher', color: 'amber', online: false, note: '12 leads this week', week: [6, 7, 5, 7, 6] },
    { id: 'kemi', name: 'Kemi Ojo', email: 'kemi@3gs.network', role: 'reviewer', color: 'green', online: true, note: '4 emails sent', week: [4, 3, 5, 4, 6] },
    { id: 'dayo', name: 'Dayo Martins', email: 'dayo@3gs.network', role: 'viewer', color: 'cyan', online: false, note: 'Looked in yesterday', week: [1, 0, 2, 1, 1] },
  ],
  teams: [
    { id: 'visibility', name: 'Visibility', icon: 'eye', color: 'violet', serviceIds: LINES[0].map(slug), memberIds: ['ife', 'kemi'] },
    { id: 'intelligence', name: 'Intelligence', icon: 'search', color: 'blue', serviceIds: LINES[1].map(slug), memberIds: ['tobi', 'zainab'] },
    { id: 'partnerships', name: 'Partnerships', icon: 'match', color: 'green', serviceIds: LINES[2].map(slug), memberIds: ['tobi', 'chidi', 'dayo'] },
  ],
  invites: [],
  signIn: { providers: ['google', 'microsoft', 'okta'], workDomainOnly: true, inviteOnly: true },
  mailboxes: {},
  leads: [
    lead('lumeva', 'Lumeva Homes', 'Adaeze Bello', 'Managing Director', 'chidi', 83, 'Partner Finder™', 7, { industry: 'Real estate', location: 'Lagos, Nigeria', employees: '11 to 50' }),
    lead('basira', 'Basira Health', 'Dr Halima Sani', 'Chief Operating Officer', 'zainab', 68, 'Partnership Accelerator™', 3, { industry: 'Healthcare', location: 'Kano, Nigeria' }),
    lead('orchid', 'Orchid Freight', 'Femi Okoro', 'Commercial Director', 'chidi', 71, 'Revenue Engine™', 7, { industry: 'Logistics', location: 'Lagos, Nigeria' }),
    lead('sunpath', 'Sunpath Energy', 'Kunle Ade', 'Founder', 'zainab', 76, 'Partner Finder™', 0, { industry: 'Energy', location: 'Abuja, Nigeria' }),
    { ...lead('quillstone', 'Quillstone Pay', 'Ngozi Eze', 'Head of Growth', 'ife', 78, 'Google My Name™', 7, { industry: 'Payments', location: 'Lagos, Nigeria' }), sentAt: '2026-12-24T14:05:00.000Z' },
    lead('tola-finch', 'Tola & Finch Studio', 'Tola Finch', 'Creative Director', 'ife', 45, null, 2, { industry: 'Design', location: 'Ibadan, Nigeria', employees: '2 to 10' }),
    lead('kestrel', 'Kestrel Foods', 'Amaka Obi', 'Sales Director', 'tobi', 74, 'Market Mapper™', 7, { industry: 'Food', location: 'Enugu, Nigeria' }),
    { ...lead('marlow', 'Marlow Clinics', 'Dr Seun Bassey', 'Medical Director', 'chidi', 66, 'Growth Partner™', 7, { industry: 'Healthcare', location: 'Port Harcourt, Nigeria' }), checks: 'failed' },
  ],
})

/** From a real run of the engine. */
export const TYPICAL_SECONDS = [306, 17, 159, 82, 85, 98, 82]

function lead(id: string, company: string, contactName: string, contactTitle: string, ownerId: string, score: number, offer: string | null, done: number, extra: Partial<LeadInput>): LeadRecord {
  const domain = `${slug(company)}.example`
  const finished = done === 7 || score < 60
  return {
    id, ownerId, score, offer, head: done, startedAt: finished ? 0 : null, seconds: finished ? TYPICAL_SECONDS.slice(0, done) : null,
    input: { company, website: `https://${domain}`, contactName, contactTitle, contactEmail: `${slug(contactName.replace(/^dr /i, '').split(' ')[0]!)}@${domain}`, industry: '', location: '', employees: '', revenue: '', notes: '', passMark: 60, ...extra },
    rewrites: [], edits: {}, checks: 'passed', sentAt: null, isNew: false,
  }
}
