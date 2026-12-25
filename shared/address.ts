const PERSONAL = new Set(['aol.com', 'gmail.com', 'googlemail.com', 'hotmail.com', 'icloud.com', 'live.com', 'mail.com', 'me.com', 'outlook.com', 'proton.me', 'protonmail.com', 'yahoo.com', 'yahoo.co.uk', 'ymail.com'])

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

/**
 * Why a contact's email looks wrong for their company, or null when it fits.
 * The API checks the same thing before an email can go. This says it sooner.
 */
export function addressConcern(email: string, website: string): string | null {
  const domain = email.trim().toLowerCase().split('@')[1]
  const url = /^https?:\/\//i.test(website.trim()) ? website.trim() : `https://${website.trim()}`
  if (!domain?.includes('.') || !URL.canParse(url)) return null
  const site = new URL(url).hostname.replace(/^www\./, '')
  if (!site.includes('.') || domain === site || domain.endsWith(`.${site}`) || site.endsWith(`.${domain}`)) return null
  if (PERSONAL.has(domain)) return `This is a personal address, not one at ${site}.`
  return apart(domain, site) <= 2 ? `Check the spelling. Their website is ${site}.` : `Their website is ${site}, so check this is the right address.`
}
