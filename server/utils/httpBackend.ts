import { FetchError } from 'ofetch'
import type { Review, Run } from '#shared/contract'
import type { Backend } from './backend'
import { RuleError } from './backend'
import { readEvents } from './eventStream'

/**
 * Talks to your layer in front of the engine. These paths are a proposal:
 * change them here and nothing else in the app needs to move.
 */
export function createHttpBackend(baseURL: string, token: string): Backend {
  const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {}
  const api = $fetch.create({ baseURL, headers })
  const at = encodeURIComponent

  async function call<T>(path: string, method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' = 'GET', body?: object): Promise<T> {
    try {
      return await api(path, { method, body }) as T
    }
    catch (error) {
      if (error instanceof FetchError && [409, 422].includes(error.status ?? 0)) {
        throw new RuleError(error.data?.message ?? 'That change was refused.', error.status)
      }
      throw error
    }
  }
  async function orNull<T>(request: Promise<T>): Promise<T | null> {
    try {
      return await request
    }
    catch (error) {
      if (error instanceof FetchError && error.status === 404) return null
      throw error
    }
  }

  async function* watch<T>(path: string, signal: AbortSignal): AsyncGenerator<T> {
    const reply = await fetch(new URL(path, `${baseURL.replace(/\/$/, '')}/`), { signal, headers: { ...headers, Accept: 'text/event-stream' } })
    if (reply.status === 404) throw new RuleError('That lead no longer exists.', 404)
    if (!reply.ok || !reply.body) throw new Error(`Live updates answered ${reply.status}`)
    yield* readEvents<T>(reply.body)
  }

  return {
    me: id => orNull(call(`/members/${at(id)}/me`)),
    memberByEmail: email => orNull(call(`/members/by-email/${at(email)}`)),
    acceptInvite: (email, name) => orNull(call('/invites/accept', 'POST', { email, name })),
    addMember: (email, name) => call('/members', 'POST', { email, name }),
    dashboard: teamId => call(`/dashboard?team=${at(teamId)}`),
    leads: () => call('/leads'),
    sameCompany: website => call(`/leads/same-company?website=${at(website)}`),
    startLead: (input, owner) => call('/leads', 'POST', { ...input, ownerId: owner.id, sender: { name: owner.name } }),
    run: id => orNull(call(`/leads/${at(id)}/run`)),
    watchRun: (id, signal) => watch<Run>(`leads/${at(id)}/run/events`, signal),
    rerun: (id, input) => call(`/leads/${at(id)}/run`, 'POST', input),
    history: id => call(`/leads/${at(id)}/runs`),
    earlierRun: (id, runId) => orNull(call(`/leads/${at(id)}/runs/${at(runId)}`)),
    correctAddress: (id, email) => call(`/leads/${at(id)}/address`, 'PUT', { email }),
    review: (id, reader) => orNull(call(`/leads/${at(id)}/email?as=${at(reader.id)}`)),
    saveEmail: (id, edit, editor) => call(`/leads/${at(id)}/email`, 'PUT', { ...edit, memberId: editor.id }),
    checkEmail: (id, editor) => call(`/leads/${at(id)}/email/check`, 'POST', { memberId: editor.id }),
    rewriteEmail: (id, note, editor) => call(`/leads/${at(id)}/email/rewrite`, 'POST', { note, memberId: editor.id }),
    leadWithService: (id, name, editor) => call(`/leads/${at(id)}/email/service`, 'POST', { name, memberId: editor.id }),
    judgeCheck: (id, input, reader) => call(`/leads/${at(id)}/email/feedback`, 'PUT', { ...input, memberId: reader.id }),
    watchReview: (id, reader, signal) => watch<Review>(`leads/${at(id)}/email/events?as=${at(reader.id)}`, signal),
    sendEmail: (id, confirmed, sender) => call(`/leads/${at(id)}/email/send`, 'POST', { confirmed, memberId: sender.id }),
    services: () => call('/services'),
    members: () => call('/members'),
    setRole: (id, role) => call(`/members/${at(id)}`, 'PATCH', { role }),
    invites: () => call('/invites'),
    invite: input => call('/invites', 'POST', input),
    teams: () => call('/teams'),
    createTeam: input => call('/teams', 'POST', input),
    updateTeam: (id, input) => call(`/teams/${at(id)}`, 'PUT', input),
    deleteTeam: id => call(`/teams/${at(id)}`, 'DELETE'),
    signInSettings: () => call('/settings/sign-in'),
    saveSignInSettings: settings => call('/settings/sign-in', 'PUT', settings),
    workspace: () => call('/workspace'),
    connectMailbox: (id, input) => call(`/members/${at(id)}/mailbox`, 'PUT', input),
    disconnectMailbox: id => call(`/members/${at(id)}/mailbox`, 'DELETE'),
  }
}
