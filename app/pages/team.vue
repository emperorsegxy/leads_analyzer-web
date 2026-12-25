<script setup lang="ts">
import type { Invite, Team } from '#shared/contract'

const { ready, me, refresh: refreshMe, allowed } = useWorkspace()
const route = useRoute()
await ready
const { show } = useToast()
const canManage = computed(() => allowed('manage'))

const { data: teams, refresh: refreshTeams } = await useFetch('/api/teams')
const { data: members, refresh: refreshMembers } = await useFetch('/api/members', { key: 'members' })
const { data: services } = await useFetch('/api/services')
const { data: settings, refresh: refreshSettings } = await useFetch('/api/sign-in')
const { data: invites, refresh: refreshInvites } = await useAsyncData('invites', () => canManage.value ? useRequestFetch()<Invite[]>('/api/invites') : Promise.resolve([] as Invite[]))

const editing = ref<Team | 'new' | null>(null)
const inviting = ref(false)
const filter = ref<string | null>(null)
const selectedId = ref<string | null>(null)

const shown = computed(() => {
  const ids = teams.value?.find(t => t.id === filter.value)?.memberIds
  return (members.value ?? []).filter(m => !ids || ids.includes(m.id))
})
const selected = computed(() => shown.value.find(m => m.id === selectedId.value) ?? shown.value[0])
const teamNames = (id: string) => teams.value?.filter(t => t.memberIds.includes(id)).map(t => t.name).join(', ') || 'No team yet'

async function teamSaved(message: string) {
  editing.value = null
  await Promise.all([refreshTeams(), refreshMe()])
  if (!teams.value?.some(t => t.id === filter.value)) filter.value = null
  show(message)
}
async function inviteSent() {
  inviting.value = false
  await refreshInvites()
  show('Invite sent')
}

const mailboxNews: Record<string, string> = { connected: 'Mailbox connected', mismatch: 'Connect the mailbox you sign in with.', failed: 'The mailbox didn’t connect. Try again.' }
onMounted(() => {
  const news = mailboxNews[route.query.mailbox as string]
  if (!news) return
  show(news)
  navigateTo('/team', { replace: true })
})
</script>

<template>
  <main v-if="me">
    <div class="page-head">
      <h1>Teams and people</h1>
      <button v-if="canManage" type="button" class="btn primary" :aria-expanded="inviting" @click="inviting = !inviting"><AppIcon name="plus" :size="17" class="plus" :class="{ inviting }" />{{ inviting ? 'Close' : 'Invite' }}</button>
    </div>
    <Transition name="pop"><InviteForm v-if="inviting" :domain="me.workspace.domain" @sent="inviteSent" /></Transition>

    <h2 class="first">Teams</h2>
    <div class="grid-cards teams">
      <component :is="canManage ? 'button' : 'div'" v-for="team in teams" :key="team.id" :type="canManage ? 'button' : undefined" class="card team" :class="{ lift: canManage, on: editing !== 'new' && editing?.id === team.id }" @click="canManage && (editing = team)">
        <IconTile :icon="team.icon" :color="team.color" :size="50" />
        <span class="grow"><b>{{ team.name }}</b><span class="muted small">{{ plural(team.memberIds.length, 'person', 'people') }}, {{ plural(team.serviceIds.length, 'service') }}</span></span>
        <span v-if="canManage" class="muted small">Edit</span>
      </component>
      <button v-if="canManage" type="button" class="team new" @click="editing = 'new'"><IconTile icon="plus" :size="50" /><b>New team</b></button>
    </div>
    <Transition name="pop" mode="out-in">
      <TeamEditor v-if="editing" :key="editing === 'new' ? 'new' : editing.id" :team="editing === 'new' ? null : editing" :teams="teams ?? []" :members="members ?? []" :services="services ?? []" :my-id="me.member.id" @saved="teamSaved" @close="editing = null" />
    </Transition>

    <div class="section-head">
      <h2>People</h2>
      <div class="wrap-row" role="group" aria-label="Show team">
        <ToggleTag plain :on="!filter" @click="filter = null">Everyone</ToggleTag>
        <ToggleTag v-for="team in teams" :key="team.id" plain :on="filter === team.id" :color="team.color" @click="filter = team.id">{{ team.name }}</ToggleTag>
      </div>
    </div>
    <TransitionGroup tag="div" name="list" class="grid-cards">
      <button v-for="person in shown" :key="person.id" type="button" class="card lift person" :aria-pressed="selected?.id === person.id" @click="selectedId = person.id">
        <span class="between"><UserAvatar :name="person.name" :color="person.color" :size="52" :online="person.online" /><BaseChip :color="roleLabels[person.role].color">{{ roleLabels[person.role].name }}</BaseChip></span>
        <span><span class="display name">{{ person.name }}</span><span class="muted">{{ teamNames(person.id) }}</span></span>
        <span class="between end"><span class="muted small">{{ person.note }}</span><span class="week" :data-color="person.color" aria-hidden="true"><i v-for="(n, i) in person.week" :key="i" :style="{ height: `${5 + n * 4}px` }" /></span></span>
      </button>
      <div v-for="invite in filter ? [] : invites ?? []" :key="invite.id" class="card person waiting">
        <span class="between"><UserAvatar :name="invite.email" :size="52" /><BaseChip :color="roleLabels[invite.role].color">{{ roleLabels[invite.role].name }}</BaseChip></span>
        <span><span class="display name">{{ invite.email }}</span><span class="muted">Invite sent, waiting for them</span></span>
      </div>
    </TransitionGroup>

    <div class="settings">
      <RoleCard v-if="selected" :member="selected" :editable="canManage" @changed="refreshMembers(); refreshMe()" />
      <div class="stack">
        <MailboxCard v-if="allowed('send')" :mailbox="me.mailbox" :email="me.member.email" @changed="refreshMe" />
        <SignInCard v-if="settings" :settings="settings" :domain="me.workspace.domain" :editable="allowed('signIn')" @changed="refreshSettings" />
      </div>
    </div>
  </main>
</template>

<style scoped>
.first { margin-bottom: 12px; }
.plus { transition: transform .35s var(--ease); }
.plus.inviting { transform: rotate(45deg); }
.teams { gap: 14px; }
.team { display: flex; align-items: center; gap: 14px; padding: 16px 18px; border: 0; border-radius: 20px; text-align: left; }
button.team, .person { cursor: pointer; }
.team b, .team .small { display: block; overflow-wrap: anywhere; }
.team:hover :deep(.tile) { transform: rotate(-6deg) scale(1.06); }
.new { background: none; box-shadow: inset 0 0 0 1.5px #cbd7f0; color: var(--primary-deep); }
.on, .person[aria-pressed="true"] { box-shadow: 0 0 0 2px var(--primary), var(--shadow); }
.person { display: flex; flex-direction: column; gap: 16px; padding: 22px; border: 0; text-align: left; }
.waiting { background: none; box-shadow: inset 0 0 0 1.5px var(--line-strong); cursor: default; }
.between { display: flex; align-items: center; justify-content: space-between; gap: 14px; }
.end { align-items: end; }
.name { display: block; font-size: 18px; overflow-wrap: anywhere; }
.week { display: flex; align-items: end; gap: 4px; height: 34px; }
.week i { width: 8px; border-radius: 5px; background: var(--c-fill); opacity: .45; }
.week i:last-child { opacity: 1; }
.settings { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px; align-items: start; margin-top: 24px; }
.stack { display: grid; gap: 20px; }
@media (max-width: 900px) { .settings { grid-template-columns: minmax(0, 1fr); } }
</style>
