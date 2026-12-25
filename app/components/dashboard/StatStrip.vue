<script setup lang="ts">
import type { Color, Dashboard } from '#shared/contract'
import type { IconName } from '~/utils/icons'

const props = defineProps<{ stats: Dashboard['stats'] }>()
const items = computed<{ label: string, note: string, value: number, unit?: string, icon: IconName, color: Color | 'grey' }[]>(() => [
  { label: 'Leads researched', note: 'All teams, this month', value: props.stats.researched, icon: 'people', color: 'blue' },
  { label: 'Running now', note: 'You can leave these to it', value: props.stats.running, icon: 'pulse', color: 'violet' },
  { label: 'Waiting for you', note: 'In this team', value: props.stats.waiting, icon: 'mail', color: 'amber' },
  { label: 'Emails sent', note: 'All teams, this month', value: props.stats.sent, icon: 'plane', color: 'green' },
  { label: 'Average run', note: 'From start to email', value: props.stats.averageMinutes, unit: 'min', icon: 'clock', color: 'grey' },
])
</script>

<template>
  <section class="card strip" aria-label="Key numbers">
    <div v-for="item in items" :key="item.label" class="row">
      <IconTile :icon="item.icon" :color="item.color" :size="50" round />
      <span class="grow"><span class="display number"><CountUp :value="item.value" /><template v-if="item.unit"> {{ item.unit }}</template></span><b>{{ item.label }}</b><span class="muted small">{{ item.note }}</span></span>
    </div>
  </section>
</template>

<style scoped>
.strip { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 20px; }
.number, b, .small { display: block; }
.number { font-size: 26px; }
b { font-size: 14px; }
@media (max-width: 1080px) { .strip { grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); } }
</style>
