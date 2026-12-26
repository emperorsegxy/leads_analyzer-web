<script setup lang="ts">
import type { Lead } from '#shared/contract'

type Filter = 'all' | 'waiting' | 'running' | 'finished'
const { data: leads } = await useFetch('/api/leads')
const { data: members } = await useFetch('/api/members', { key: 'members' })
const filter = ref<Filter>('all')

const groupOf = (lead: Lead): Filter => ({ 'ready': 'waiting', 'needs-edits': 'waiting', 'running': 'running', 'sent': 'finished', 'not-a-fit': 'finished', 'failed': 'finished' } as const)[lead.status]
const options = (['all', 'waiting', 'running', 'finished'] as const).map(value => ({ value, name: value[0]!.toUpperCase() + value.slice(1) }))
/** One card per company, in the order their leads ran. */
const companies = computed(() => {
  const groups = new Map<string, Lead[]>()
  for (const lead of leads.value ?? []) {
    if (filter.value !== 'all' && groupOf(lead) !== filter.value) continue
    groups.set(lead.companyKey, [...groups.get(lead.companyKey) ?? [], lead])
  }
  return [...groups]
})
</script>

<template>
  <main>
    <div class="page-head"><h1>All leads</h1><ChoicePills v-model="filter" class="filter" label="Show" :options="options" /></div>
    <TransitionGroup tag="div" name="list" class="grid-cards"><CompanyCard v-for="[key, group] in companies" :key="key" :leads="group" :members="members ?? []" /></TransitionGroup>
    <p v-if="!companies.length" class="card muted">No leads here yet.</p>
  </main>
</template>

<style scoped>
.filter { width: min(440px, 100%); }
.grid-cards { align-items: start; }
</style>
