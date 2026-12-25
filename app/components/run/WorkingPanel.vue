<script setup lang="ts">
import type { Color, StepId, StepProgress } from '#shared/contract'

defineProps<{ step: StepProgress, color: Color, company: string }>()
const copy: Record<StepId, { title: (company: string) => string, note: string }> = {
  research: { title: c => `Reading up on ${c}`, note: 'Every fact keeps its source. Anything without one is marked, not guessed.' },
  qualify: { title: () => 'Scoring the lead', note: 'Five scores out of 20. The total has to beat your pass mark.' },
  pains: { title: () => 'Working out what hurts', note: 'Uses only the checked research, with no new searching.' },
  rank: { title: () => 'Choosing which pain to lead with', note: 'Weighs how much it hurts against how well you can fix it.' },
  match: { title: () => 'Finding the right service', note: 'Compares every service in the 3GS catalogue.' },
  write: { title: () => 'Writing the email', note: 'One hook, one pain, one ask.' },
  check: { title: () => 'Checking the email', note: 'Nine checks. A draft that fails goes back to the writer, up to ten times.' },
}
</script>

<template>
  <div>
    <PanelHead :icon="step.id" :color="color" :title="copy[step.id].title(company)" :note="copy[step.id].note" />
    <div class="split" :data-color="color">
      <AgentList :agents="step.agents" :icon="step.id" />
      <div class="stage"><StepScene :step="step.id" /></div>
    </div>
  </div>
</template>

<style scoped>
.split { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 28px; align-items: center; }
.stage { display: grid; place-items: center; padding: 20px; border-radius: 20px; background: var(--c-tint); transition: background .5s; }
@media (max-width: 720px) { .split { grid-template-columns: minmax(0, 1fr); } }
</style>
