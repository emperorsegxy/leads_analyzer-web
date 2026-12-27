import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { longDate } from '../app/utils/labels'
import { GONE_REASONS, goneWhy, readRecheck, recheckView } from '../app/utils/recheck'

const kept = {
  url: 'https://harbourhomes.example/news/showroom',
  claim: 'Opened a showroom',
  confirmed_date: '2026-03-04',
  status: 'kept',
}
const gone = [
  { url: 'https://harbourhomes.example/jobs/sales', claim: 'Hiring sales lead', reason: 'expired', detail: 'The advert closed.' },
  { url: 'https://harbourhomes.example/news/open-day', claim: 'Held an open day', reason: "page wouldn't open", detail: 'The page timed out.' },
  { url: 'https://northwindclinics.example/blog/other', claim: 'Opened a second clinic', reason: 'not about them', detail: 'The page names another clinic.' },
  { url: 'https://harbourhomes.example/news/missing', claim: 'Launched a weekend viewing', reason: 'not found', detail: 'The link is gone.' },
] as const

const research = {
  headline: 'Harbour Homes opened a showroom',
  signals: [{ date: '2026-03-04', text: 'Opened a showroom', source: 'harbourhomes.example', url: kept.url, kind: 'launch' as const }],
  facts: [],
  conflicts: [],
}

const researchStep = {
  id: 'research' as const,
  state: 'done' as const,
  agents: [],
  result: '1 signal',
  finding: research.headline,
  seconds: 12,
  reused: false,
}

describe('rechecked earlier news', () => {
  it('shows kept news as checked again from an earlier run, with its confirmed date and link', () => {
    const view = recheckView(readRecheck({ result: { ...research, recheck: { kept: [kept], gone: [] } } }))
    expect(view).not.toBeNull()
    expect(view!.kept).toHaveLength(1)
    expect(view!.kept[0]).toMatchObject({
      claim: 'Opened a showroom',
      url: kept.url,
    })
    expect(view!.kept[0]!.note.toLowerCase()).toMatch(/earlier run/)
    expect(view!.kept[0]!.note.toLowerCase()).toMatch(/checked again/)
    expect(view!.kept[0]!.when).toContain(longDate('2026-03-04'))
    expect(view!.gone).toEqual([])
  })

  it.each(gone)('shows gone news and why it is gone: $reason', (item) => {
    const view = recheckView(readRecheck({ result: { ...research, recheck: { kept: [], gone: [item] } } }))
    expect(view).not.toBeNull()
    expect(view!.gone).toHaveLength(1)
    expect(view!.gone[0]).toMatchObject({ claim: item.claim, url: item.url, reason: item.reason })
    expect(view!.kept).toEqual([])
  })

  it('shows every gone item with its own reason', () => {
    const view = recheckView(readRecheck({ result: { ...research, recheck: { kept: [], gone: [...gone] } } }))
    expect(view!.gone.map(item => item.reason)).toEqual(['expired', "page wouldn't open", 'not about them', 'not found'])
    expect(view!.gone.map(item => item.claim)).toEqual(gone.map(item => item.claim))
  })

  it('reads recheck from the research result, including camelCase dates from the API', () => {
    const camel = { url: kept.url, claim: kept.claim, confirmedDate: '2026-03-04', status: 'kept' }
    const view = recheckView(readRecheck({ result: { ...research, recheck: { kept: [camel], gone: [] } } }))
    expect(view!.kept[0]!.when).toContain(longDate('2026-03-04'))
  })

  it.each([
    ['result.data.recheck', { result: { ...research, data: { recheck: { kept: [kept], gone: [] } } } }],
    ['result.findings.recheck', { result: { ...research, findings: { recheck: { kept: [kept], gone: [] } } } }],
    ['result.detail.recheck', { result: { ...research, detail: { recheck: { kept: [kept], gone: [] } } } }],
    ['step.recheck', { result: research, step: { ...researchStep, recheck: { kept: [kept], gone: [] } } }],
    ['step.data.recheck', { result: research, step: { ...researchStep, data: { recheck: { kept: [kept], gone: [] } } } }],
    ['step.findings.recheck', { result: research, step: { ...researchStep, findings: { recheck: { kept: [kept], gone: [] } } } }],
    ['step.detail.recheck', { result: research, step: { ...researchStep, detail: { recheck: { kept: [kept], gone: [] } } } }],
  ] as const)('reads recheck from %s', (_where, payload) => {
    const view = recheckView(readRecheck(payload))
    expect(view!.kept[0]!.claim).toBe('Opened a showroom')
  })

  it('renders nothing extra when recheck is absent or both lists are empty', () => {
    expect(readRecheck({ result: research })).toBeNull()
    expect(readRecheck({ result: { ...research, recheck: { kept: [], gone: [] } } })).toBeNull()
    expect(readRecheck({ result: research, step: researchStep })).toBeNull()
    expect(recheckView(null)).toBeNull()
  })

  it('keeps the Research step using the recheck view, and stays quiet without it', () => {
    const vue = readFileSync('app/components/run/ResearchResult.vue', 'utf8')
    const page = readFileSync('app/pages/leads/[id]/index.vue', 'utf8')
    expect(vue).toContain('readRecheck')
    expect(vue).toContain('recheckView')
    expect(vue).toMatch(/earlier run/)
    expect(vue).toMatch(/checked again/)
    expect(page).toContain('ResearchResult')
    expect(page).toMatch(/:step="step"/)
  })
})

describe('gone reasons a salesperson can read', () => {
  it('lists not supported and date unclear with the other gone reasons', () => {
    expect(GONE_REASONS).toEqual(['expired', "page wouldn't open", 'not about them', 'not found', 'not supported', 'date unclear'])
  })

  it('says we couldn’t confirm the claim from the page when the reason is not supported', () => {
    const item = { url: 'https://harbourhomes.example/news/showroom', claim: 'Opened a showroom', reason: 'not supported', detail: 'The page no longer mentions the showroom.' }
    const view = recheckView(readRecheck({ result: { ...research, recheck: { kept: [], gone: [item] } } }))
    expect(view!.gone[0]).toMatchObject({ claim: item.claim, url: item.url, reason: 'not supported' })
    expect(view!.gone[0]!.why).toBe('Couldn’t confirm the claim from the page')
    expect(goneWhy('not supported')).toBe('Couldn’t confirm the claim from the page')
    expect(view!.gone[0]!.why.toLowerCase()).not.toMatch(/backs up the claim/)
  })

  it('says the story date is unclear when the reason is date unclear', () => {
    const item = { url: 'https://harbourhomes.example/jobs/sales', claim: 'Hiring sales lead', reason: 'date unclear', detail: 'The page has no date that can be checked.' }
    const view = recheckView(readRecheck({ result: { ...research, recheck: { kept: [], gone: [item] } } }))
    expect(view!.gone[0]).toMatchObject({ claim: item.claim, url: item.url, reason: 'date unclear' })
    expect(view!.gone[0]!.why.toLowerCase()).toMatch(/story date is unclear/)
    expect(goneWhy('date unclear').toLowerCase()).toMatch(/story date is unclear/)
  })

  it('shows Harbour Gifts gone news as not supported in plain words', () => {
    const item = { url: 'https://harbourgifts.example/news/workshop', claim: 'Opened a gift workshop', reason: 'not supported', detail: 'The workshop is no longer on the page.' }
    const view = recheckView(readRecheck({ result: { headline: 'Harbour Gifts opened a workshop', signals: [], facts: [], conflicts: [], recheck: { kept: [], gone: [item] } } }))
    expect(view!.gone[0]!.claim).toBe('Opened a gift workshop')
    expect(view!.gone[0]!.why).toBe('Couldn’t confirm the claim from the page')
  })

  it('shows Northwind Clinics gone news as date unclear in plain words', () => {
    const item = { url: 'https://northwindclinics.example/blog/hours', claim: 'Opened Saturday hours', reason: 'date unclear', detail: 'The post has no clear day or month.' }
    const view = recheckView(readRecheck({ result: { headline: 'Northwind Clinics changed its hours', signals: [], facts: [], conflicts: [], recheck: { kept: [], gone: [item] } } }))
    expect(view!.gone[0]!.claim).toBe('Opened Saturday hours')
    expect(view!.gone[0]!.why.toLowerCase()).toMatch(/story date is unclear/)
  })

  it('still shows an unknown future gone reason without crashing', () => {
    const item = { url: 'https://harbourgifts.example/news/later', claim: 'Started a loyalty card', reason: 'moved elsewhere', detail: 'The story now lives on another site.' }
    expect(() => recheckView(readRecheck({ result: { ...research, recheck: { kept: [], gone: [item] } } }))).not.toThrow()
    const view = recheckView(readRecheck({ result: { ...research, recheck: { kept: [], gone: [item] } } }))
    expect(view!.gone[0]).toMatchObject({ claim: item.claim, url: item.url, reason: 'moved elsewhere' })
    expect(view!.gone[0]!.why).toBeTruthy()
    expect(goneWhy('moved elsewhere')).toBeTruthy()
  })

  it('shows the plain gone wording on the Research step', () => {
    const vue = readFileSync('app/components/run/ResearchResult.vue', 'utf8')
    expect(vue).toMatch(/item\.why/)
  })
})

describe('month-only confirmed dates', () => {
  it('shows a full November range as November 2026', () => {
    expect(longDate('2026-11-01 to 2026-11-30')).toBe('November 2026')
  })

  it('still shows a single November day as 15 November 2026', () => {
    expect(longDate('2026-11-15')).toBe('15 November 2026')
  })

  it('shows a Harbour Gifts leap February range as February 2024', () => {
    expect(longDate('2024-02-01 to 2024-02-29')).toBe('February 2024')
  })

  it('shows a Northwind Clinics April range as April 2026', () => {
    expect(longDate('2026-04-01 to 2026-04-30')).toBe('April 2026')
  })

  it('shows a kept Harbour Homes date range as the month, not the first day', () => {
    const item = { url: 'https://harbourhomes.example/news/showroom', claim: 'Opened a showroom', confirmed_date: '2026-11-01 to 2026-11-30', status: 'kept' }
    const view = recheckView(readRecheck({ result: { ...research, recheck: { kept: [item], gone: [] } } }))
    expect(view!.kept[0]!.when).toContain('November 2026')
    expect(view!.kept[0]!.when).not.toContain('1 November 2026')
  })
})
