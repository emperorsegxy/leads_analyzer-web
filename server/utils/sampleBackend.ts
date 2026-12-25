import type { Lead, Member, TeamInput, WaitingItem } from '#shared/contract'
import { COLORS } from '#shared/contract'
import { createSampleData } from '../data/sample'
import type { Backend } from './backend'
import { RuleError } from './backend'

/** Keeps everything in memory, so a restart puts the sample back. */
export function createSampleBackend(data = createSampleData()): Backend {
  const findTeam = (id: string) => {
    const team = data.teams.find(t => t.id === id)
    if (!team) throw new RuleError('That team no longer exists.', 404)
    return team
  }
  const checkTeam = (input: TeamInput, ownId?: string) => {
    const name = input.name.toLowerCase()
    if (data.teams.some(t => t.id !== ownId && t.name.toLowerCase() === name)) throw new RuleError('Another team already has that name.')
    if (input.memberIds.some(id => !data.members.some(m => m.id === id))) throw new RuleError('One of those people isn’t in the workspace.', 422)
    if (input.serviceIds.some(id => !data.services.some(s => s.id === id))) throw new RuleError('One of those services isn’t in the catalogue.', 422)
  }
  const newMember = (email: string, name: string, role: Member['role']): Member => {
    const member: Member = { id: crypto.randomUUID(), name, email, role, color: COLORS[data.members.length % COLORS.length]!, online: true, note: 'Just joined', week: [0, 0, 0, 0, 0] }
    data.members.push(member)
    return member
  }
  const waitingFor = (lead: Lead): WaitingItem => ({
    leadId: lead.id,
    title: `${lead.status === 'needs-edits' ? 'Fix' : 'Review'} the email to ${lead.contact}`,
    company: lead.company,
    when: { lumeva: '8 min ago', orchid: '1 hour ago' }[lead.id] ?? 'Yesterday',
    kind: lead.status === 'needs-edits' ? 'failed' : lead.note.includes('confirm') ? 'confirm' : 'clear',
    reason: lead.status === 'needs-edits' ? 'Didn’t pass' : lead.note,
  })

  return {
    async me(id) {
      const member = data.members.find(m => m.id === id)
      if (!member) return null
      return { member, workspace: data.workspace, teams: data.teams.filter(t => t.memberIds.includes(id)), mailbox: data.mailboxes[id] ?? null }
    },
    async memberByEmail(email) {
      return data.members.find(m => m.email === email) ?? null
    },
    async acceptInvite(email, name) {
      const invite = data.invites.find(i => i.email === email)
      if (!invite) return null
      data.invites = data.invites.filter(i => i !== invite)
      return newMember(email, name, invite.role)
    },
    async addMember(email, name) {
      return newMember(email, name, 'viewer')
    },

    async dashboard(teamId) {
      const waiting = data.leads.filter(l => l.teamId === teamId && ['ready', 'needs-edits'].includes(l.status))
      return {
        stats: { researched: 48, running: 2, waiting: waiting.length, sent: 30, averageMinutes: 12 },
        funnel: [
          { name: 'Researched', count: 48, note: 'One of these is still being researched.' },
          { name: 'Qualified', count: 35, note: '12 weren’t a fit, and one hasn’t been scored yet.' },
          { name: 'Passed checks', count: 33, note: 'One is still running, and one used all ten drafts without passing.' },
          { name: 'Sent', count: 30, note: 'Three more passed and need a go-ahead.' },
        ],
        qualified: { count: 35, scored: 47 },
        offers: [
          { name: 'Partner Finder™', count: 11 },
          { name: 'Google My Name™', count: 8 },
          { name: 'Revenue Engine™', count: 6 },
          { name: 'Growth Partner™', count: 5 },
          { name: 'Others', count: 4 },
        ],
        recent: data.leads.slice(0, 6),
        waiting: waiting.map(waitingFor),
      }
    },
    async leads() { return data.leads },
    async services() { return data.services },

    async members() { return data.members },
    async setRole(id, role) {
      const member = data.members.find(m => m.id === id)
      if (!member) throw new RuleError('That person is no longer here.', 404)
      if (member.role === 'owner' || role === 'owner') throw new RuleError('Every workspace needs an owner. Hand it over instead.')
      member.role = role
      return member
    },
    async invites() { return data.invites },
    async invite(input) {
      if (data.signIn.workDomainOnly && !input.email.endsWith(`@${data.workspace.domain}`)) throw new RuleError(`Only ${data.workspace.domain} addresses can join.`, 422)
      if (data.members.some(m => m.email === input.email)) throw new RuleError('They’re already in the workspace.')
      if (data.invites.some(i => i.email === input.email)) throw new RuleError('They already have an invite.')
      const invite = { ...input, id: crypto.randomUUID() }
      data.invites.push(invite)
      return invite
    },

    async teams() { return data.teams },
    async createTeam(input) {
      checkTeam(input)
      const team = { ...input, id: crypto.randomUUID() }
      data.teams.push(team)
      return team
    },
    async updateTeam(id, input) {
      const team = findTeam(id)
      checkTeam(input, id)
      return Object.assign(team, input)
    },
    async deleteTeam(id) {
      findTeam(id)
      if (data.teams.length === 1) throw new RuleError('Keep at least one team.')
      data.teams = data.teams.filter(t => t.id !== id)
      for (const lead of data.leads) if (lead.teamId === id) lead.teamId = null
    },

    async signInSettings() { return data.signIn },
    async saveSignInSettings(settings) { return (data.signIn = settings) },
    async workspace() { return data.workspace },

    async connectMailbox(id, { provider, email, tracksReplies }) {
      return (data.mailboxes[id] = { provider, email, tracksReplies })
    },
    async disconnectMailbox(id) {
      delete data.mailboxes[id]
    },
  }
}
