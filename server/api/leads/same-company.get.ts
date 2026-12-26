import { getQuery } from 'nuxt/server'
import { websiteSchema } from '#shared/contract'

/** Empty while the website is still being typed. */
export default defineMemberHandler('see', async ({ event, backend }) => {
  const website = websiteSchema.safeParse(getQuery(event).website)
  return website.success ? backend.sameCompany(website.data) : []
})
