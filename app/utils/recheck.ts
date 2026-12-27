import { longDate } from './labels'

export const GONE_REASONS = ['expired', "page wouldn't open", 'not about them', 'not found', 'not supported', 'date unclear'] as const
export type GoneReason = (typeof GONE_REASONS)[number]

const GONE_WHY: Record<GoneReason, string> = {
  'expired': 'expired',
  "page wouldn't open": "page wouldn't open",
  'not about them': 'not about them',
  'not found': 'not found',
  'not supported': 'Couldn’t confirm the claim from the page',
  'date unclear': 'The story date is unclear',
}

/** Plain wording for a gone reason. Unknown future reasons still show as written. */
export const goneWhy = (reason: string) => GONE_WHY[reason as GoneReason] ?? reason

export interface RecheckKept {
  url: string | null
  claim: string
  confirmedDate: string | null
  status: string | null
}
export interface RecheckGone {
  url: string | null
  claim: string
  reason: string
  detail: string | null
}
export interface Recheck {
  kept: RecheckKept[]
  gone: RecheckGone[]
}

export interface RecheckKeptView {
  claim: string
  url: string | null
  when: string
  note: string
}
export interface RecheckGoneView {
  claim: string
  url: string | null
  reason: string
  why: string
  detail: string | null
}
export interface RecheckView {
  kept: RecheckKeptView[]
  gone: RecheckGoneView[]
}

const KEPT_NOTE = 'From an earlier run, checked again'

type Bag = Record<string, unknown>

const asBag = (value: unknown): Bag | null => value && typeof value === 'object' && !Array.isArray(value) ? value as Bag : null
const text = (value: unknown) => typeof value === 'string' && value.trim() ? value.trim() : null

/** Looks through the research result and the Research step, including nested data the API may send. */
function bagsOf(value: unknown): Bag[] {
  const bag = asBag(value)
  if (!bag) return []
  return [bag, asBag(bag.data), asBag(bag.findings), asBag(bag.detail)].filter((item): item is Bag => !!item)
}

function keptOf(value: unknown): RecheckKept | null {
  const item = asBag(value)
  const claim = text(item?.claim)
  if (!item || !claim) return null
  return {
    url: text(item.url),
    claim,
    confirmedDate: text(item.confirmedDate) ?? text(item.confirmed_date),
    status: text(item.status),
  }
}

function goneOf(value: unknown): RecheckGone | null {
  const item = asBag(value)
  const claim = text(item?.claim)
  const reason = text(item?.reason)
  if (!item || !claim || !reason) return null
  return { url: text(item.url), claim, reason, detail: text(item.detail) }
}

function recheckOf(value: unknown): Recheck | null {
  const bag = asBag(value)
  if (!bag) return null
  const kept = Array.isArray(bag.kept) ? bag.kept.flatMap(item => keptOf(item) ?? []) : []
  const gone = Array.isArray(bag.gone) ? bag.gone.flatMap(item => goneOf(item) ?? []) : []
  return kept.length || gone.length ? { kept, gone } : null
}

/**
 * The Research step currently reads structured findings from `results.research`.
 * Recheck may also arrive on the step itself, or under `data`, `findings` or `detail`.
 */
export function readRecheck(payload: { result?: unknown, step?: unknown }): Recheck | null {
  for (const bag of [...bagsOf(payload.result), ...bagsOf(payload.step)]) {
    const found = recheckOf(bag.recheck)
    if (found) return found
  }
  return null
}

const whenOf = (date: string | null) => date ? `Confirmed ${longDate(date)}` : 'Confirmed on this run'

/** Copy for the Research step. Null when there is nothing extra to show. */
export function recheckView(recheck: Recheck | null): RecheckView | null {
  if (!recheck || (!recheck.kept.length && !recheck.gone.length)) return null
  return {
    kept: recheck.kept.map(item => ({
      claim: item.claim,
      url: item.url,
      when: whenOf(item.confirmedDate),
      note: KEPT_NOTE,
    })),
    gone: recheck.gone.map(item => ({
      claim: item.claim,
      url: item.url,
      reason: item.reason,
      why: goneWhy(item.reason),
      detail: item.detail,
    })),
  }
}
