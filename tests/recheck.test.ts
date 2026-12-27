import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { longDate } from '../app/utils/labels'
import { readRecheck, recheckView } from '../app/utils/recheck'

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
