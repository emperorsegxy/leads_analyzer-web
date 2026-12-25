<script setup lang="ts">
const { ready, team } = useWorkspace()
await ready
const { data: members } = await useFetch('/api/members', { key: 'members' })
const { data: dashboard, error, refresh } = await useFetch('/api/dashboard', { query: { team: computed(() => team.value?.id) } })

const heading = computed(() => {
  const n = dashboard.value?.waiting.length ?? 0
  return n ? `${plural(n, 'lead needs', 'leads need')} you today` : 'Nothing needs you right now'
})
</script>

<template>
  <main>
    <div v-if="error" class="card"><h1>The dashboard didn’t load</h1><p class="muted">{{ errorText(error) }}</p><button class="btn primary retry" type="button" @click="refresh()">Try again</button></div>
    <template v-else-if="dashboard">
      <div class="page-head"><h1>{{ heading }}</h1><BaseChip v-if="team" :color="team.color">{{ team.name }}</BaseChip></div>
      <StatStrip :stats="dashboard.stats" />
      <div class="grid wide-left"><RecentLeads :leads="dashboard.recent" :members="members ?? []" /><LeadFunnel :steps="dashboard.funnel" :qualified="dashboard.qualified" /></div>
      <div class="grid wide-right"><OfferDonut :offers="dashboard.offers" /><WaitingList :items="dashboard.waiting" /></div>
    </template>
  </main>
</template>

<style scoped>
.grid { display: grid; gap: 20px; margin-top: 20px; }
.wide-left { grid-template-columns: minmax(0, 1fr) 330px; }
.wide-right { grid-template-columns: 400px minmax(0, 1fr); }
.retry { margin-top: 18px; }
@media (max-width: 1080px) { .wide-left, .wide-right { grid-template-columns: minmax(0, 1fr); } }
</style>
