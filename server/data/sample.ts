import type { Invite, Lead, Mailbox, Member, Service, SignInSettings, Team } from '#shared/contract'

// Invented companies and people. Service names come from the 3GS catalogue.

const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-')

const LINES = [
  ['Google My Name', 'Authority Builder', 'LinkedIn Growth Engine', 'Content Command Centre', 'Brand Launchpad', 'Reputation Shield', 'Creator Connect'],
  ['Prospect Intelligence', 'Market Mapper', 'Competitor Radar', 'Partner Finder', 'Customer Discovery Lab', 'Expansion Blueprint', 'Commercial Due Diligence', 'Fintech Market Access'],
  ['Growth Partner', 'Market Entry Partner', 'Partnership Accelerator', 'Revenue Engine', 'Merchant Growth Program', 'Investor Readiness Program', 'Fractional CGO'],
] as const

export interface SampleData {
  workspace: { name: string, domain: string }
  services: Service[]
  members: Member[]
  teams: Team[]
  invites: Invite[]
  signIn: SignInSettings
  mailboxes: Record<string, Mailbox>
  leads: Lead[]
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
    { id: 'lumeva', company: 'Lumeva Homes', contact: 'Adaeze Bello', score: 83, offer: 'Partner Finder™', stepsDone: 7, status: 'ready', note: '2 to confirm', ownerId: 'chidi', teamId: 'partnerships' },
    { id: 'basira', company: 'Basira Health', contact: 'Dr Halima Sani', score: 68, offer: null, stepsDone: 3, status: 'running', note: 'About 5 min left', ownerId: 'zainab', teamId: null },
    { id: 'orchid', company: 'Orchid Freight', contact: 'Femi Okoro', score: 71, offer: 'Revenue Engine™', stepsDone: 7, status: 'ready', note: 'All clear', ownerId: 'chidi', teamId: 'partnerships' },
    { id: 'sunpath', company: 'Sunpath Energy', contact: 'Kunle Ade', score: null, offer: null, stepsDone: 0, status: 'running', note: 'Just started', ownerId: 'zainab', teamId: null },
    { id: 'quillstone', company: 'Quillstone Pay', contact: 'Ngozi Eze', score: 78, offer: 'Google My Name™', stepsDone: 7, status: 'sent', note: 'Yesterday', ownerId: 'ife', teamId: 'visibility' },
    { id: 'tola-finch', company: 'Tola & Finch Studio', contact: 'Tola Finch', score: 45, offer: null, stepsDone: 2, status: 'not-a-fit', note: 'Under your 60', ownerId: 'ife', teamId: null },
    { id: 'kestrel', company: 'Kestrel Foods', contact: 'Amaka Obi', score: 74, offer: 'Market Mapper™', stepsDone: 7, status: 'ready', note: '1 to confirm', ownerId: 'tobi', teamId: 'intelligence' },
    { id: 'marlow', company: 'Marlow Clinics', contact: 'Dr Seun Bassey', score: 66, offer: 'Growth Partner™', stepsDone: 7, status: 'needs-edits', note: 'Ten drafts tried', ownerId: 'chidi', teamId: 'partnerships' },
  ],
})
