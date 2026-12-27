<script setup lang="ts">
import type { Lead, Member } from '#shared/contract'
import { STEPS } from '#shared/contract'

const props = defineProps<{ leads: Lead[], members: Member[] }>()
const owner = (lead: Lead) => props.members.find(m => m.id === lead.ownerId)
const step = (lead: Lead) => lead.stepsDone >= STEPS.length ? 'Done' : lead.status === 'not-a-fit' ? 'Stopped at Qualify' : STEPS[lead.stepsDone]!.name
</script>

<template>
  <section class="card">
    <div class="head"><h2>Recent leads</h2><NuxtLink to="/leads" class="btn quiet">View all</NuxtLink></div>
    <div class="scroll">
      <table>
        <thead><tr><th scope="col">Lead</th><th scope="col">Score</th><th scope="col" class="wide">Best offer</th><th scope="col" class="wide">Step</th><th scope="col" class="widest">Owner</th><th scope="col">Status</th></tr></thead>
        <tbody>
          <tr v-for="lead in leads" :key="lead.id">
            <th scope="row"><NuxtLink :to="`/leads/${lead.id}`"><b>{{ lead.company }}</b><span class="muted small">{{ lead.contact }}</span></NuxtLink></th>
            <td>{{ lead.score ?? 'Not yet' }}</td>
            <td class="wide">{{ lead.offer ?? (lead.status === 'not-a-fit' ? 'None' : 'Not picked yet') }}</td>
            <td class="wide">{{ step(lead) }}<StepStrip class="steps" :done="lead.stepsDone" :running="lead.status === 'running'" /></td>
            <td class="widest"><span v-if="owner(lead)" class="owner"><UserAvatar :name="owner(lead)!.name" :color="owner(lead)!.color" :size="28" />{{ owner(lead)!.name.split(' ')[0] }}</span></td>
            <td><BaseChip :color="statusLabels[lead.status].color">{{ statusLabels[lead.status].name }}</BaseChip></td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<style scoped>
.head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
.scroll { overflow-x: auto; }
table { width: 100%; border-collapse: separate; border-spacing: 0; text-align: left; }
th, td { padding: 12px 12px 12px 0; border-top: 1px solid var(--line); font-weight: 400; }
thead th { border-top: 0; padding-top: 0; color: var(--ink-muted); font-size: 13px; }
a { display: grid; align-content: center; min-height: 44px; color: var(--ink); }
a:hover b { color: var(--primary); }
.head a { display: inline-flex; color: var(--ink-muted); }
.steps { width: 110px; margin-top: 6px; }
.steps :deep(i) { height: 5px; }
.owner { display: flex; align-items: center; gap: 8px; }
/* Drops the details you can open the lead for, so the status always fits. */
@media (max-width: 860px) { .widest { display: none; } }
@media (max-width: 720px) { .wide { display: none; } td:last-child { padding-right: 0; } }
</style>
