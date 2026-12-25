<script setup lang="ts">
import type { RankedPain, StepResults } from '#shared/contract'

const props = defineProps<{ result: StepResults['pains'], ranked?: RankedPain[] }>()
const impact = (id: string) => props.ranked?.find(r => r.painId === id)?.impact
</script>

<template>
  <div class="pains">
    <article v-for="(pain, i) in result.items" :key="pain.id" class="pain">
      <div class="between"><IconTile :icon="painLook(i).icon" :color="painLook(i).color" /><BaseChip :color="pain.evidence === 'observed' ? 'green' : 'grey'">{{ pain.evidence === 'observed' ? 'Seen' : 'Inferred' }}</BaseChip></div>
      <div class="grow"><b>{{ pain.name }}</b><p class="muted">{{ pain.cost }}</p></div>
      <div v-if="impact(pain.id)" class="between small muted">Impact {{ impact(pain.id) }}<MeterBar class="grow" :value="impact(pain.id)!" :color="painLook(i).color" /></div>
    </article>
  </div>
</template>

<style scoped>
.pains { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
.pain { display: flex; flex-direction: column; gap: 12px; padding: 18px; border: 1px solid #e6ebf5; border-radius: 18px; transition: transform .4s var(--ease), box-shadow .4s, border-color .3s; }
.pain:hover { transform: translateY(-3px); border-color: transparent; box-shadow: 0 16px 34px rgb(37 58 120 / 9%); }
.pain p { margin-top: 3px; }
.between { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
@media (max-width: 720px) { .pains { grid-template-columns: minmax(0, 1fr); } }
</style>
