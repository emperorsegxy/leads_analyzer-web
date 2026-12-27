<script setup lang="ts">
import type { IconName } from '~/utils/icons'

const { me, team, allowed, chooseTeam } = useWorkspace()
const { clear } = useUserSession()
const { show } = useToast()
const route = useRoute()

const links: { to: string, name: string, icon: IconName }[] = [
  { to: '/', name: 'Dashboard', icon: 'dashboard' },
  { to: '/leads', name: 'Leads', icon: 'list' },
  { to: '/team', name: 'Team', icon: 'people' },
]
const open = ref(false)
const account = useTemplateRef<HTMLElement>('account')

watch(() => route.fullPath, () => (open.value = false))
const closeOutside = (event: PointerEvent) => {
  if (!account.value?.contains(event.target as Node)) open.value = false
}
onMounted(() => document.addEventListener('pointerdown', closeOutside))
onBeforeUnmount(() => document.removeEventListener('pointerdown', closeOutside))

function switchTo(id: string, name: string) {
  chooseTeam(id)
  open.value = false
  show(`Now in ${name}`)
}
async function signOut() {
  await clear()
  clearNuxtData()
  await navigateTo('/login')
}
</script>

<template>
  <header>
    <NuxtLink to="/" class="home" aria-label="Leads Analyzer, dashboard"><AppLogo /></NuxtLink>
    <nav aria-label="Main">
      <NuxtLink v-for="link in links" :key="link.to" :to="link.to" class="btn quiet tab" :aria-label="link.name">
        <AppIcon :name="link.icon" :size="18" /><span>{{ link.name }}</span>
      </NuxtLink>
      <NuxtLink v-if="allowed('research')" to="/leads/new" class="btn primary" aria-label="New lead">
        <AppIcon name="plus" :size="17" /><span>New lead</span>
      </NuxtLink>
      <div v-if="me" ref="account" class="account" @keydown.esc="open = false">
        <button type="button" class="me" aria-label="Your account" :aria-expanded="open" @click="open = !open">
          <UserAvatar :name="me.member.name" :color="me.member.color" online />
        </button>
        <Transition name="pop">
          <div v-if="open" class="menu">
            <p class="who"><b>{{ me.member.name }}</b><span class="muted small">{{ roleLabels[me.member.role].name }}, {{ me.workspace.name }}</span></p>
            <button v-for="item in me.teams" :key="item.id" type="button" class="item" :aria-pressed="item.id === team?.id" @click="switchTo(item.id, item.name)">
              <IconTile :icon="item.icon" :color="item.color" :size="34" /><span class="grow">{{ item.name }}</span>
              <AppIcon v-if="item.id === team?.id" name="tick" :size="18" class="now" />
            </button>
            <hr>
            <NuxtLink to="/team" class="item">Team and sign-in settings</NuxtLink>
            <button type="button" class="item out" @click="signOut">Sign out</button>
          </div>
        </Transition>
      </div>
    </nav>
  </header>
</template>

<style scoped>
header { display: flex; white-space: nowrap; align-items: center; justify-content: space-between; gap: 8px; padding: 18px 0; }
nav { display: flex; align-items: center; gap: 4px; }
.primary { margin: 0 6px; }
.tab.router-link-exact-active { background: var(--blue-tint); color: var(--primary-deep); }
.account { position: relative; }
.me { display: block; padding: 0; border: 0; border-radius: 50%; background: none; cursor: pointer; transition: transform .3s var(--spring); }
.me:hover { transform: scale(1.06); }
.menu { position: absolute; white-space: normal; top: 54px; right: 0; z-index: 20; width: 270px; padding: 10px; border-radius: 20px; background: #fff; box-shadow: 0 4px 10px rgb(16 27 59 / 5%), 0 26px 60px rgb(37 58 120 / 20%); transform-origin: top right; }
.who { display: grid; padding: 8px 10px 12px; }
.item { display: flex; align-items: center; gap: 10px; width: 100%; min-height: 46px; padding: 0 8px; border: 0; border-radius: 12px; background: none; color: var(--ink); text-align: left; cursor: pointer; transition: background .2s; }
.item:hover { background: var(--ground); }
.now { color: var(--green); }
.out { color: #b0202d; }
hr { margin: 8px 0; border: 0; border-top: 1px solid var(--line); }
@media (max-width: 860px) {
  .tab { padding: 0 12px; }
}
@media (max-width: 720px) {
  nav .btn { padding: 0 13px; }
  nav .btn span, .home :deep(.display) { display: none; }
}
</style>
