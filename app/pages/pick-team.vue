<script setup lang="ts">
definePageMeta({ layout: 'plain' })

const { ready, me, chooseTeam } = useWorkspace()
await ready
const { data: members } = await useFetch('/api/members', { key: 'members' })
const picked = ref<string | null>(null)

const peopleIn = (ids: string[]) => (members.value ?? []).filter(m => ids.includes(m.id)).slice(0, 5)
async function pick(id: string) {
  if (picked.value) return
  picked.value = id
  chooseTeam(id)
  await new Promise(resolve => setTimeout(resolve, 650))
  await navigateTo('/')
}
</script>

<template>
  <main v-if="me">
    <UserAvatar :name="me.member.name" :color="me.member.color" :size="84" />
    <h1>Good to see you, {{ me.member.name.split(' ')[0] }}</h1>
    <p class="muted">You’re in {{ plural(me.teams.length, 'team') }}. Which one are you working with today?</p>
    <div class="teams">
      <button v-for="team in me.teams" :key="team.id" type="button" class="card lift" :aria-pressed="picked === team.id" @click="pick(team.id)">
        <IconTile :icon="picked === team.id ? 'tick' : team.icon" :color="team.color" :size="72" />
        <span><span class="display name">{{ team.name }}</span><span class="muted">{{ plural(team.serviceIds.length, 'service') }}</span></span>
        <span class="stack"><UserAvatar v-for="person in peopleIn(team.memberIds)" :key="person.id" :name="person.name" :color="person.color" :size="34" /></span>
      </button>
    </div>
  </main>
</template>

<style scoped>
main { text-align: center; }
h1 { margin: 20px 0 6px; }
.teams { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr)); gap: 18px; max-width: 760px; margin: 34px auto 0; }
.card { display: grid; justify-items: center; gap: 16px; padding: 30px 22px; border: 0; cursor: pointer; }
.card[aria-pressed="true"] { box-shadow: 0 0 0 2px var(--primary), var(--shadow-lift); }
.name { display: block; font-size: 18px; }
.stack { display: flex; }
.stack > * { margin-left: -9px; box-shadow: 0 0 0 2.5px #fff; }
</style>
