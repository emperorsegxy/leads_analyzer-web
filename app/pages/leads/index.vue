<script setup lang="ts">
import type { Lead } from '#shared/contract'

type Filter = 'all' | 'waiting' | 'running' | 'finished'
const { data: leads } = await useFetch('/api/leads')
const { data: members } = await useFetch('/api/members', { key: 'members' })
const filter = ref<Filter>('all')

const groupOf = (lead: Lead): Filter => ({ 'ready': 'waiting', 'needs-edits': 'waiting', 'running': 'running', 'sent': 'finished', 'not-a-fit': 'finished', 'failed': 'finished' } as const)[lead.status]
const options = (['all', 'waiting', 'running', 'finished'] as const).map(value => ({ value, name: value[0]!.toUpperCase() + value.slice(1) }))
const shown = computed(() => (leads.value ?? []).filter(l => filter.value === 'all' || groupOf(l) === filter.value))
const owner = (lead: Lead) => members.value?.find(m => m.id === lead.ownerId)
</script>

<template>
  <main>
    <div class="page-head"><h1>All leads</h1><ChoicePills v-model="filter" class="filter" label="Show" :options="options" /></div>
    <TransitionGroup tag="div" name="list" class="grid-cards">
      <NuxtLink v-for="lead in shown" :key="lead.id" :to="`/leads/${lead.id}`" class="card lift lead">
        <span class="top"><UserAvatar :name="lead.company" color="blue" :size="46" class="square" /><ScoreRing :score="lead.score" /></span>
        <span><span class="display name">{{ lead.company }}</span><span class="muted">{{ lead.contact }}</span></span>
        <StepStrip :done="lead.stepsDone" :running="lead.status === 'running'" />
        <span class="top"><BaseChip :color="statusLabels[lead.status].color">{{ statusLabels[lead.status].name }}</BaseChip><span class="note muted small">{{ lead.note }}<UserAvatar v-if="owner(lead)" :name="owner(lead)!.name" :color="owner(lead)!.color" :size="28" /></span></span>
      </NuxtLink>
    </TransitionGroup>
    <p v-if="!shown.length" class="card muted">No leads here yet.</p>
  </main>
</template>

<style scoped>
.filter { width: min(440px, 100%); }
.lead { display: flex; flex-direction: column; gap: 16px; padding: 22px; color: var(--ink); }
.top { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.avatar.square { border-radius: 15px; }
.name { display: block; font-size: 18px; }
.note { display: flex; align-items: center; gap: 9px; text-align: right; }
</style>
