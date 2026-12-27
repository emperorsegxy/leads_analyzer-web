import { describe, expect, it, vi } from 'vitest'
import { isLocked } from '../server/utils/lockedSite'

const answers = (status: number, location?: string) => vi.fn(async () => new Response(null, { status, headers: location ? { location } : {} })) as unknown as typeof fetch

describe('sample sign-in on a live site', () => {
  it('works when Vercel asks strangers to sign in first', async () => {
    expect(await isLocked('leads.example', answers(401))).toBe(true)
    expect(await isLocked('leads.example', answers(302, 'https://vercel.com/sso-api?url=x'))).toBe(true)
  })
  it('is refused when anyone can open the site', async () => {
    expect(await isLocked('leads.example', answers(200))).toBe(false)
    expect(await isLocked('leads.example', answers(302, '/login'))).toBe(false)
    expect(await isLocked('leads.example', answers(302, 'https://vercel.com.evil.example/'))).toBe(false)
  })
  it('is refused when it can’t tell', async () => {
    expect(await isLocked('leads.example', answers(500))).toBe(false)
    expect(await isLocked('leads.example', vi.fn(async () => { throw new Error('no answer') }) as unknown as typeof fetch)).toBe(false)
  })
  it('asks as a stranger, without following redirects', async () => {
    const ask = answers(401)
    await isLocked('leads.example', ask)
    const [url, options] = vi.mocked(ask).mock.calls[0]!
    expect(url).toBe('https://leads.example/login')
    expect(options?.redirect).toBe('manual')
    expect(new Headers(options?.headers).has('cookie')).toBe(false)
  })
})
