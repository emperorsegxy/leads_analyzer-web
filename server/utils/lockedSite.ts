import type { RequestEvent } from 'nuxt/server'
import { getRequestHost } from 'nuxt/server'

/**
 * True when Vercel stops strangers before they reach this site. Asks the site's own address the
 * way a stranger would: Vercel answers with its own sign-in instead of our page.
 */
export async function isLocked(host: string, ask: typeof fetch = fetch): Promise<boolean> {
  try {
    const reply = await ask(`https://${host}/login`, { redirect: 'manual', headers: { accept: 'text/html' }, signal: AbortSignal.timeout(5000) })
    void reply.body?.cancel()
    if (reply.status === 401) return true
    const to = reply.headers.get('location')
    return reply.status >= 300 && reply.status < 400 && !!to && new URL(to, `https://${host}`).hostname === 'vercel.com'
  }
  catch {
    return false
  }
}

/**
 * Sample sign-in lets anyone in as an owner. That's fine on your own computer, and on a live
 * site only while nobody else can open it. If it can't tell, the answer is no.
 */
export async function maySignInAsSample(event: RequestEvent): Promise<boolean> {
  return import.meta.dev || isLocked(getRequestHost(event, { xForwardedHost: false }))
}
