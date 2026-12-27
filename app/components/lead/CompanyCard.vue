<script setup lang="ts">
import type { Lead, Member } from '#shared/contract'

/** Everyone at one company. The first one ran last. */
const props = defineProps<{ leads: Lead[], members: Member[] }>()
const lead = computed(() => props.leads[0]!)
const owner = (one: Lead) => props.members.find(m => m.id === one.ownerId)
</script>

<template>
  <NuxtLink v-if="leads.length === 1" :to="`/leads/${lead.id}`" class="card lift lead">
    <span class="top"><UserAvatar :name="lead.company" color="blue" :size="46" class="square" /><ScoreRing :score="lead.score" /></span>
    <span><span class="display name">{{ lead.company }}</span><span class="muted">{{ lead.contact }}</span></span>
    <StepStrip :done="lead.stepsDone" :running="lead.status === 'running'" />
    <span class="top"><BaseChip :color="statusLabels[lead.status].color">{{ statusLabels[lead.status].name }}</BaseChip><span class="note muted small">{{ lead.note }}<UserAvatar v-if="owner(lead)" :name="owner(lead)!.name" :color="owner(lead)!.color" :size="28" /></span></span>
    <span v-if="lead.weak"><BaseChip color="amber">May be a weak lead</BaseChip></span>
    <span v-if="lead.runs > 1" class="runs small muted"><AppIcon name="clock" :size="15" />{{ plural(lead.runs, 'run') }}</span>
  </NuxtLink>
  <section v-else class="card lead">
    <span class="top"><UserAvatar :name="lead.company" color="blue" :size="46" class="square" /><BaseChip color="pink">{{ plural(leads.length, 'contact') }}</BaseChip></span>
    <h2 class="name">{{ lead.company }}</h2>
    <ul>
      <li v-for="one in leads" :key="one.id">
        <NuxtLink :to="`/leads/${one.id}`"><ScoreRing :score="one.score" /><span class="grow"><b>{{ one.contact }}</b><span class="muted small">{{ one.note }}{{ one.weak ? '. May be a weak lead' : '' }}</span></span><BaseChip :color="statusLabels[one.status].color">{{ statusLabels[one.status].name }}</BaseChip></NuxtLink>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.lead { display: flex; flex-direction: column; gap: 16px; padding: 22px; color: var(--ink); }
.top { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.avatar.square { border-radius: 15px; }
.name { display: block; font-size: 18px; }
.note { display: flex; align-items: center; gap: 9px; text-align: right; }
.runs { display: flex; align-items: center; gap: 6px; margin-top: -6px; }
ul { display: grid; gap: 4px; margin: -6px -12px -10px; padding: 0; list-style: none; }
a:not(.card) { display: flex; align-items: center; gap: 12px; min-height: 60px; padding: 6px 12px; border-radius: 16px; color: var(--ink); transition: background .2s, transform .4s var(--ease); }
a:not(.card):hover { background: var(--ground); transform: translateX(3px); }
li b, li .small { display: block; overflow-wrap: anywhere; }
</style>
