const PERSONAL = new Set(['aol.com', 'gmail.com', 'googlemail.com', 'hotmail.com', 'icloud.com', 'live.com', 'mail.com', 'me.com', 'outlook.com', 'proton.me', 'protonmail.com', 'yahoo.com', 'yahoo.co.uk', 'ymail.com'])

/** Shared inboxes, which no one's name is on. */
const SHARED = new Set(['admin', 'business', 'careers', 'ceo', 'contact', 'contactus', 'enquiries', 'enquiry', 'finance', 'founder', 'hello', 'help', 'hi', 'hr', 'info', 'inquiries', 'inquiry', 'legal', 'mail', 'marketing', 'md', 'media', 'office', 'partnerships', 'press', 'reception', 'sales', 'support', 'team'])
const TITLES = new Set(['alhaji', 'arc', 'barr', 'chief', 'dr', 'engr', 'miss', 'mr', 'mrs', 'ms', 'pastor', 'prof', 'sir'])
/** Letters that don't fit, such as a middle initial. */
const STRAY = 2

/** How many letters to add, drop or change to turn one into the other. */
function apart(one: string, other: string): number {
  let row = Array.from({ length: other.length + 1 }, (_, j) => j)
  for (const [i, a] of [...one].entries()) {
    const next = [i + 1]
    for (const [j, b] of [...other].entries()) next.push(Math.min(row[j + 1]! + 1, next[j]! + 1, row[j]! + (a === b ? 0 : 1)))
    row = next
  }
  return row.at(-1)!
}

const wordsOf = (text: string) => text.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '').match(/[a-z]+/g) ?? []

/**
 * The fewest letters left over after taking out pieces of the person's name: the start of
 * a word, down to one initial, or any three letters in a row, as in "liz" for Elizabeth.
 */
function unexplained(part: string, words: string[]): number {
  const fits = (piece: string) => words.some(w => w.startsWith(piece) || (piece.length > 2 && w.includes(piece)))
  const left = Array.from({ length: part.length + 1 }, () => 0)
  for (let i = part.length - 1; i >= 0; i--) {
    left[i] = 1 + left[i + 1]!
    for (let j = i + 1; j <= part.length; j++) if (fits(part.slice(i, j))) left[i] = Math.min(left[i]!, left[j]!)
  }
  return left[0]!
}

/** Whether the address seems to carry another person's name, such as the last contact's. */
export function someoneElse(email: string, contact: string, company = ''): boolean {
  const parts = wordsOf(email.split('@')[0]!)
  const name = wordsOf(contact).filter(w => !TITLES.has(w))
  const whole = parts.join('')
  if (!whole || !name.length || SHARED.has(whole) || parts.some(p => SHARED.has(p))) return false
  // Both names are there, so anything else is a middle name.
  if (name.length > 1 && whole.includes(name[0]!) && whole.includes(name.at(-1)!)) return false
  // Another spelling of the same name.
  if (parts.some(p => name.some(w => w.length > 4 && apart(p, w) <= 1))) return false
  return unexplained(whole, [...name, ...wordsOf(company)]) > STRAY
}

/**
 * Why a contact's email looks wrong for their company or for them, or null when it fits.
 * The API checks the same things before an email can go. This says it sooner.
 */
export function addressConcern(email: string, website: string, contact = '', company = ''): string | null {
  const wrong = domainConcern(email, website)
  if (wrong || !/@[^@\s]+\.[a-z]{2,}$/i.test(email.trim()) || !contact.trim()) return wrong
  return someoneElse(email, contact, company) ? `This doesn’t look like ${contact.trim()}’s address. Check it’s theirs.` : null
}

function domainConcern(email: string, website: string): string | null {
  const domain = email.trim().toLowerCase().split('@')[1]
  const url = /^https?:\/\//i.test(website.trim()) ? website.trim() : `https://${website.trim()}`
  if (!domain?.includes('.') || !URL.canParse(url)) return null
  const site = new URL(url).hostname.replace(/^www\./, '')
  if (!site.includes('.') || domain === site || domain.endsWith(`.${site}`) || site.endsWith(`.${domain}`)) return null
  if (PERSONAL.has(domain)) return `This is a personal address, not one at ${site}.`
  return apart(domain, site) <= 2 ? `Check the spelling. Their website is ${site}.` : `Their website is ${site}, so check this is the right address.`
}
