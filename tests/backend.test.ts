import { beforeEach, describe, expect, it } from 'vitest'
import type { TeamInput } from '../shared/contract'
import { can, signInSettingsSchema, teamInputSchema } from '../shared/contract'
import type { Backend } from '../server/utils/backend'
import { createSampleBackend } from '../server/utils/sampleBackend'

const input: TeamInput = { name: 'Lagos sales', icon: 'spark', color: 'pink', serviceIds: ['partner-finder'], memberIds: ['tobi'] }
let backend: Backend
beforeEach(() => { backend = createSampleBackend() })

describe('teams', () => {
  it('creates, renames and deletes a team', async () => {
    const team = await backend.createTeam(input)
    expect((await backend.me('tobi'))!.teams).toHaveLength(3)
    await backend.updateTeam(team.id, { ...input, name: 'Abuja sales', memberIds: ['kemi'] })
    expect((await backend.me('tobi'))!.teams).toHaveLength(2)
    await backend.deleteTeam(team.id)
    expect(await backend.teams()).toHaveLength(3)
  })
  it('refuses a name that is taken, whatever its case', async () => {
    await expect(backend.createTeam({ ...input, name: 'PARTNERSHIPS' })).rejects.toThrow('already has that name')
  })
  it('keeps the last team', async () => {
    await backend.deleteTeam('visibility')
    await backend.deleteTeam('intelligence')
    await expect(backend.deleteTeam('partnerships')).rejects.toThrow('at least one team')
  })
  it('keeps the leads of a deleted team', async () => {
    const before = (await backend.leads()).length
    await backend.deleteTeam('partnerships')
    expect(await backend.leads()).toHaveLength(before)
  })
  it('needs a name and at least one person', () => {
    expect(teamInputSchema.safeParse({ ...input, name: '  ' }).success).toBe(false)
    expect(teamInputSchema.safeParse({ ...input, memberIds: [] }).success).toBe(false)
  })
})

describe('people and sign-in', () => {
  it('never changes or hands out the owner role', async () => {
    await expect(backend.setRole('tobi', 'viewer')).rejects.toThrow('needs an owner')
    await expect(backend.setRole('kemi', 'owner')).rejects.toThrow('needs an owner')
  })
  it('only invites work addresses, once', async () => {
    await expect(backend.invite({ email: 'a@gmail.com', role: 'viewer' })).rejects.toThrow('3gs.network')
    await backend.invite({ email: 'new@3gs.network', role: 'reviewer' })
    await expect(backend.invite({ email: 'new@3gs.network', role: 'viewer' })).rejects.toThrow('already')
    expect(await backend.acceptInvite('new@3gs.network', 'New Person')).toMatchObject({ role: 'reviewer' })
    expect(await backend.acceptInvite('new@3gs.network', 'New Person')).toBeNull()
  })
  it('keeps one way to sign in', () => {
    expect(signInSettingsSchema.safeParse({ providers: [], workDomainOnly: true, inviteOnly: true }).success).toBe(false)
  })
  it('lets researchers start runs but not send', () => {
    expect(can('researcher', 'research')).toBe(true)
    expect(can('researcher', 'send')).toBe(false)
    expect(can('admin', 'signIn')).toBe(false)
  })
})
