<script setup lang="ts">
import type { Lead } from '#shared/contract'

/** `same` is the person being typed, when we already have them. */
defineProps<{ leads: Lead[], same?: Lead, contact: string }>()
defineEmits<{ update: [lead: Lead] }>()
</script>

<template>
  <section class="card known" role="status">
    <span class="top"><UserAvatar :name="leads[0]!.company" color="blue" :size="46" class="square" /><span><h2>You already have {{ leads[0]!.company }}</h2><span class="muted">{{ same ? `${same.contact} is there too, so update that lead and run it again.` : contact ? `${contact} will be added as another contact there.` : 'Is it one of these people?' }}</span></span></span>
    <TransitionGroup tag="ul" name="list">
      <li v-for="lead in leads" :key="lead.id" :class="{ same: lead === same }">
        <NuxtLink :to="`/leads/${lead.id}`"><UserAvatar :name="lead.contact" color="pink" :size="34" /><span class="grow"><b>{{ lead.contact }}</b><span class="muted small">{{ lead.offer ?? lead.note }}</span></span><BaseChip :color="statusLabels[lead.status].color">{{ statusLabels[lead.status].name }}</BaseChip></NuxtLink>
      </li>
    </TransitionGroup>
    <button v-if="same" type="button" class="btn primary" @click="$emit('update', same)"><AppIcon name="retry" :size="18" />Update {{ same.contact }}</button>
  </section>
</template>

<style scoped>
.known { display: grid; gap: 14px; background: linear-gradient(135deg, var(--amber-tint), var(--surface) 62%); }
.top { display: flex; align-items: center; gap: 14px; }
.top .muted { display: block; margin-top: 3px; }
.avatar.square { border-radius: 15px; }
ul { display: grid; gap: 8px; margin: 0; padding: 0; list-style: none; }
a { display: flex; align-items: center; gap: 12px; min-height: 56px; padding: 8px 14px 8px 10px; border-radius: 16px; background: var(--surface); box-shadow: var(--shadow); color: var(--ink); transition: transform .4s var(--ease), box-shadow .4s; }
a:hover { transform: translateX(4px); box-shadow: var(--shadow-lift); }
.same a { box-shadow: 0 0 0 2px var(--amber-fill); }
b, .small { display: block; }
.btn { justify-self: start; }
</style>
