<script setup lang="ts">
import type { Color, WaitingItem } from '#shared/contract'

defineProps<{ items: WaitingItem[] }>()
const colors: Record<WaitingItem['kind'], Color> = { confirm: 'amber', clear: 'green', failed: 'coral' }
</script>

<template>
  <section class="card">
    <h2>Waiting for you</h2>
    <p v-if="!items.length" class="empty muted"><IconTile icon="tick" color="green" :size="56" round />Nothing to review in this team.</p>
    <TransitionGroup v-else tag="ul" name="list">
      <li v-for="item in items" :key="item.leadId">
        <NuxtLink :to="`/leads/${item.leadId}/review`">
          <IconTile :icon="item.kind === 'failed' ? 'write' : 'mail'" :color="item.kind === 'failed' ? 'coral' : 'blue'" :size="42" round />
          <span class="grow"><b>{{ item.title }}</b><span class="muted small">{{ item.company }}</span></span>
          <span class="when muted small">{{ item.when }}</span>
          <BaseChip :color="colors[item.kind]">{{ item.reason }}</BaseChip>
          <AppIcon name="next" :size="17" class="arrow" />
        </NuxtLink>
      </li>
    </TransitionGroup>
  </section>
</template>

<style scoped>
ul { margin: 14px 0 0; padding: 0; list-style: none; }
a { display: flex; align-items: center; gap: 14px; padding: 12px 0; border-top: 1px solid var(--line); color: var(--ink); }
a b, a .small { display: block; }
.arrow { transition: transform .25s var(--ease); }
a:hover .arrow { transform: translateX(4px); }
.empty { display: grid; justify-items: center; gap: 12px; padding: 40px 0; }
@media (max-width: 720px) { a .when, .arrow { display: none; } }
</style>
