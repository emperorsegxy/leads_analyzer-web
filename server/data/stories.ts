import type { LeadInput, StepId, StepResults, TrailItem } from '#shared/contract'

/**
 * Invented research for the sample backend. One story for Lumeva Homes, and one plain enough for any company.
 * Nothing here is a real finding, and the app says so on screen.
 */
export interface Story {
  results: StepResults
  email: { subject: string, lines: { text: string, paragraph: number, trail: TrailItem[] }[] }
}

export const AGENTS: Record<StepId, [role: string, activity: string][]> = {
  research: [['Research lead', 'Reading the company site and recent news'], ['Financial analyst', 'Looking for revenue and funding'], ['Services analyst', 'Listing what they sell and to whom']],
  qualify: [['Ideal customer analyst', 'Checking size, sector and growth'], ['Signals analyst', 'Weighing budget and timing'], ['Lead qualifier', 'Adding it up']],
  pains: [['Buyer analyst', 'Picturing the contact’s week'], ['Operations analyst', 'Finding day-to-day friction'], ['Strategy analyst', 'Finding pressure from the market']],
  rank: [['Severity analyst', 'Rating how much each one hurts'], ['Opportunity analyst', 'Rating how well your services fit'], ['Priority strategist', 'Putting them in order']],
  match: [['Catalogue analyst', 'Shortlisting from the catalogue'], ['Fit scorer', 'Scoring fit and impact'], ['Solutions consultant', 'Picking the headline']],
  write: [['Hook finder', 'Choosing the opening signal'], ['Email writer', 'Writing the draft'], ['Email critic', 'Marking up the draft']],
  check: [['Criteria checker', 'Tracing each claim to a source'], ['Validation judge', 'Deciding pass or rewrite']],
}

export const CHECKS = [
  ['grounded', 'Grounded', 'Claims have sources', 9], ['warm', 'Warm', 'Opens on them', 8], ['genuinely_human', 'Human', 'Reads like a person', 9],
  ['kind', 'Kind', 'No pressure', 9], ['brief', 'Brief', 'Short enough', 9], ['on_business', 'On business', 'One clear story', 9],
  ['specific', 'Specific', 'Only fits them', 8], ['urgent', 'Timely', 'A real reason now', 8], ['style', 'Style', 'No sales clichés', 10],
] as const
const checksWith = (low: Record<string, number>) => CHECKS.map(([id, name, question, score]) => ({ id, name, question, score: low[id] ?? score, passed: !(id in low) }))

const CRITERIA = [['icp_fit', 'Ideal customer'], ['budget_signal', 'Budget'], ['timing_signal', 'Timing'], ['decision_maker_access', 'Decision maker'], ['growth_indicators', 'Growth']] as const
/** Spreads a total over the engine's five scores of up to 20. */
const spread = (total: number) => CRITERIA.map((_, i) => Math.floor(total / 5) + (i < total % 5 ? 1 : 0))
const criteria = (scores: number[], why: string[]) => CRITERIA.map(([id, name], i) => ({ id, name, score: scores[i]!, why: why[i]! }))

const priority = (impact: number, fit: number) => Math.round((impact * 0.55 + fit * 0.45) * 10) / 10
const ranked = (items: [painId: string, impact: number, fit: number, services: string[]][]) =>
  items.map(([painId, impact, fit, services]) => ({ painId, impact, fit, services, priority: priority(impact, fit) })).sort((a, b) => b.priority - a.priority)

export function storyFor(lead: LeadInput, score: number, offer: string | null): Story {
  const first = lead.contactName.replace(/^(dr|mr|mrs|ms|prof)\.?\s+/i, '').split(/\s+/)[0]!
  return lead.company === 'Lumeva Homes' ? housing(lead, first) : general(lead, first, score, offer ?? 'Partnership Accelerator™')
}

function housing(lead: LeadInput, first: string): Story {
  return {
    results: {
      research: {
        headline: 'A housing company that relaunched in August and is courting employers',
        signals: [
          { date: '2026-08-29', text: 'Relaunched under a new name', source: 'News article', url: null, kind: 'news' },
          { date: '2026-08-29', text: 'Launched an employer homeownership programme', source: 'News article', url: null, kind: 'launch' },
          { date: '2026-12-05', text: 'Hired a research analyst to build automation', source: 'LinkedIn profile', url: null, kind: 'hire' },
          { date: '2026-12-18', text: 'Promoted free homeownership sessions for HR teams', source: 'Company LinkedIn page', url: null, kind: 'post' },
        ],
        facts: [
          { label: 'Based in', value: 'Lagos, Nigeria', state: 'sourced', source: 'Company site', kind: 'place' },
          { label: 'Founded', value: '2018', state: 'unverified', source: null, kind: 'age' },
          { label: 'Employees', value: '11 to 50', state: 'disputed', source: 'LinkedIn says 2 to 10', kind: 'people' },
          { label: 'Revenue', value: 'Not found', state: 'missing', source: null, kind: 'money' },
        ],
        conflicts: [{ title: `Two job titles found for ${first}`, detail: `You said ${lead.contactTitle}. LinkedIn says Chief Executive. The email leaves the title out.` }],
      },
      qualify: {
        total: 83,
        summary: 'A growing company, active right now, with a contact who can say yes.',
        criteria: criteria([17, 16, 17, 15, 18], [
          'A growing Lagos housing company with live products and employer and overseas offers.',
          'Active marketing and hiring suggest money to spend, though revenue wasn’t found.',
          'An August relaunch and December employer sessions, both dated.',
          `${first} leads the company. How much spending ${first} can approve isn’t clear.`,
          'A rebrand, a new programme and new hires within five months.',
        ]),
      },
      pains: { items: [
        { id: 'partners', name: 'Employer interest has no partners lined up behind it', cost: 'Interested HR teams go cold before anything is signed.', evidence: 'inferred' },
        { id: 'enquiries', name: 'Enquiries arrive from many places with no shared reply time', cost: 'Slow replies, and no way to tell which channel works.', evidence: 'inferred' },
        { id: 'handoffs', name: 'The programme is being sold before the handoffs are ready', cost: 'Pilots stall in paperwork and pull in senior people.', evidence: 'inferred' },
        { id: 'search', name: 'Searches still turn up the old brand name', cost: 'Careful buyers look them up and find two companies.', evidence: 'observed' },
        { id: 'routing', name: 'No rule for which company in the group answers a lead', cost: 'Partners meet several businesses, not one.', evidence: 'inferred' },
        { id: 'analyst', name: 'One analyst carries all the automation work', cost: 'When that person is busy, teams go back to spreadsheets.', evidence: 'inferred' },
      ] },
      rank: { leadPainId: 'partners', items: ranked([
        ['partners', 8.3, 5.7, ['Partner Finder™', 'Partnership Accelerator™', 'Revenue Engine™']], ['enquiries', 8, 4.7, ['Revenue Engine™']], ['handoffs', 8.7, 2, []],
        ['search', 5.3, 6.3, ['Google My Name™', 'Brand Launchpad™']], ['routing', 7.3, 2, []], ['analyst', 7, 1.3, []],
      ]) },
      match: {
        painId: 'partners',
        best: { name: 'Partner Finder™', fit: 8, impact: 8, why: 'A sourced list of developers and banks, so that interest has somewhere to go.' },
        others: [
          { name: 'Partnership Accelerator™', fit: 7, impact: 8, why: 'Turns interested partners into signed agreements. A good second step.' },
          { name: 'Revenue Engine™', fit: 7, impact: 6, why: 'Brings order to enquiries that arrive from several places.' },
        ],
        avoided: ['Authority Builder™', 'LinkedIn Growth Engine™', 'Content Command Centre™'],
        avoidedWhy: 'Their problem is partners, not visibility.',
      },
      write: { drafts: [
        { number: 1, subject: 'Growing your homeownership programme', opening: 'Your homeownership programme looks like an exciting step. Many companies at your stage find that partnerships take longer than planned.', kept: false, note: 'This could go to any company. Name the posts and say when.' },
        { number: 2, subject: 'From HR interest to a signed employer pilot', opening: 'I saw Lumeva’s posts this month inviting HR teams to free homeownership sessions.', kept: true, note: 'Opens on a dated post and gives a reason to talk now.' },
      ] },
      check: { drafts: [{ number: 1, checks: checksWith({ specific: 5, urgent: 4 }) }, { number: 2, checks: checksWith({}) }] },
    },
    email: {
      subject: 'From HR interest to a signed employer pilot',
      lines: [
        { paragraph: 1, text: 'I saw Lumeva’s posts this month inviting HR teams to free homeownership sessions.', trail: [{ kind: 'signal', text: 'Free sessions for HR teams, promoted twice this month' }, { kind: 'source', text: 'Company LinkedIn page, 18 December 2026' }] },
        { paragraph: 1, text: 'Your August launch promised to bring employers, developers and mortgage banks together.', trail: [{ kind: 'signal', text: 'New employer homeownership programme' }, { kind: 'source', text: 'News article, 29 August 2026' }] },
        { paragraph: 2, text: 'If an HR lead signs up a group but no developer has homes in their price range, that interest can go cold before it becomes a signed pilot.', trail: [{ kind: 'pain', text: 'Employer interest has no partners lined up behind it. Inferred, so the line starts with “if”.' }, { kind: 'signal', text: 'Free HR sessions, with no partners announced' }, { kind: 'source', text: 'Company LinkedIn page, 18 December 2026' }] },
        { paragraph: 3, text: 'With Partner Finder™, we’d start with one employer and shortlist the developers and banks that group would need.', trail: [{ kind: 'service', text: 'Partner Finder™, fit 8 of 10' }, { kind: 'pain', text: 'Employer interest has no partners lined up behind it' }, { kind: 'source', text: '3GS service catalogue, June 2026' }] },
        { paragraph: 4, text: 'Would you be open to a 20-minute call in January to map it out?', trail: [{ kind: 'ask', text: 'One small request, with no claim to verify.' }] },
      ],
    },
  }
}

function general(lead: LeadInput, first: string, score: number, offer: string): Story {
  const { company } = lead
  return {
    results: {
      research: {
        headline: `${company} opened a partner programme in September and is still building the team behind it`,
        signals: [
          { date: '2026-09-14', text: 'Opened a partner programme', source: 'Company site', url: null, kind: 'launch' },
          { date: '2026-10-20', text: 'Mentioned in a round-up of growing companies', source: 'News article', url: null, kind: 'news' },
          { date: '2026-11-25', text: 'Advertised for a partnerships manager', source: 'Careers page', url: null, kind: 'hire' },
          { date: '2026-12-10', text: 'Invited new partners to apply before January', source: 'Company LinkedIn page', url: null, kind: 'post' },
        ],
        facts: [
          { label: 'Based in', value: lead.location || 'Not found', state: lead.location ? 'sourced' : 'missing', source: lead.location ? 'Company site' : null, kind: 'place' },
          { label: 'Industry', value: lead.industry || 'Not found', state: lead.industry ? 'sourced' : 'missing', source: lead.industry ? 'Company site' : null, kind: 'age' },
          { label: 'Employees', value: lead.employees || 'Not found', state: lead.employees ? 'unverified' : 'missing', source: null, kind: 'people' },
          { label: 'Revenue', value: lead.revenue || 'Not found', state: lead.revenue ? 'unverified' : 'missing', source: null, kind: 'money' },
        ],
        conflicts: [],
      },
      qualify: {
        total: score,
        summary: 'Recent, dated activity and a contact who owns the problem.',
        criteria: criteria(spread(score), ['Sells to businesses and is growing, which matches your profile.', 'Hiring suggests there’s money to spend. Revenue wasn’t confirmed.', 'The partner deadline in January gives a reason to talk now.', `${first} is ${lead.contactTitle}, close enough to the decision to move it.`, 'A new programme and a new role within four months.']),
      },
      pains: { items: [
        { id: 'followup', name: 'Partner interest arrives faster than anyone can follow up', cost: 'Good partners lose interest before a second conversation.', evidence: 'inferred' },
        { id: 'role', name: 'The partnerships role is still open', cost: 'Senior people cover it on top of their own work.', evidence: 'observed' },
        { id: 'proof', name: 'There’s little public proof that the programme works', cost: 'New partners ask for examples that don’t exist yet.', evidence: 'inferred' },
        { id: 'tracking', name: 'No clear way to tell which partners bring in sales', cost: 'Time goes to the loudest partners, not the best ones.', evidence: 'inferred' },
      ] },
      rank: { leadPainId: 'followup', items: ranked([['followup', 8.2, 6.4, [offer]], ['role', 7.4, 2.2, []], ['proof', 5.6, 5.8, ['Content Command Centre™']], ['tracking', 6.3, 4.1, ['Revenue Engine™']]]) },
      match: {
        painId: 'followup',
        best: { name: offer, fit: 8, impact: 7, why: 'Takes interested partners through to a signed agreement, one clear step at a time.' },
        others: [{ name: 'Content Command Centre™', fit: 6, impact: 6, why: 'Builds the proof new partners ask for.' }, { name: 'Growth Partner™', fit: 6, impact: 5, why: 'Useful later, once the programme is steady.' }].filter(s => s.name !== offer),
        avoided: ['Investor Readiness Program™', 'Commercial Due Diligence™'],
        avoidedWhy: 'Nothing in the research points to fundraising or a deal.',
      },
      write: { drafts: [
        { number: 1, subject: 'Supporting your partner programme', opening: 'Partner programmes are an exciting way to grow. Many companies find them harder to run than expected.', kept: false, note: 'This could go to any company. Name the deadline.' },
        { number: 2, subject: 'Your January partner applications', opening: `I saw ${company} is inviting partners to apply before January.`, kept: true, note: 'Opens on a dated post and gives a reason to talk now.' },
      ] },
      check: { drafts: [{ number: 1, checks: checksWith({ specific: 4, urgent: 5 }) }, { number: 2, checks: checksWith({}) }] },
    },
    email: {
      subject: 'Your January partner applications',
      lines: [
        { paragraph: 1, text: `I saw ${company} is inviting partners to apply before January, and that you’re hiring someone to run the programme.`, trail: [{ kind: 'signal', text: 'Partner applications close before January' }, { kind: 'source', text: 'Company LinkedIn page, 10 December 2026' }] },
        { paragraph: 2, text: 'If applications arrive before that person starts, good partners can lose interest while they wait for a second conversation.', trail: [{ kind: 'pain', text: 'Partner interest arrives faster than anyone can follow up. Inferred, so the line starts with “if”.' }, { kind: 'signal', text: 'Partnerships manager role still open' }, { kind: 'source', text: 'Careers page, 25 November 2026' }] },
        { paragraph: 3, text: `With ${offer}, we’d take your first few applicants through to a signed agreement, then hand your new hire a process that works.`, trail: [{ kind: 'service', text: `${offer}, fit 8 of 10` }, { kind: 'source', text: '3GS service catalogue, June 2026' }] },
        { paragraph: 4, text: 'Would a 20-minute call in January be useful?', trail: [{ kind: 'ask', text: 'One small request, with no claim to verify.' }] },
      ],
    },
  }
}
