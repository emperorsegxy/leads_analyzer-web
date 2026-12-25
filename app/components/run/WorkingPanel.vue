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
const lines = { done: 'Done', waiting: 'Waiting' }
</script>

<template>
  <div>
    <PanelHead :icon="step.id" :color="color" :title="copy[step.id].title(company)" :note="copy[step.id].note" />
    <div class="split" :data-color="color">
      <ul>
        <li v-for="agent in step.agents" :key="agent.role">
          <span class="agent" :class="agent.state"><AppIcon :name="agent.state === 'done' ? 'tick' : step.id" :size="19" /></span>
          <span class="grow"><b>{{ agent.role }}</b><span class="muted">{{ agent.state === 'working' ? agent.activity : lines[agent.state] }}</span></span>
        </li>
      </ul>
      <div class="stage"><StepScene :step="step.id" /></div>
    </div>
  </div>
</template>

<style scoped>
.split { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 28px; align-items: center; }
ul { display: grid; gap: 20px; margin: 0; padding: 0; list-style: none; }
li { display: flex; align-items: center; gap: 14px; }
li b, li .muted { display: block; }
.agent { position: relative; display: grid; place-items: center; width: 42px; height: 42px; flex: none; border-radius: 50%; background: #f1f4fa; color: #7c88a5; transition: background .3s, color .3s; }
.agent.done { background: var(--green-tint); color: var(--green); }
.agent.working { background: var(--c-tint); color: var(--c); }
.agent.working::after { content: ''; position: absolute; inset: -4px; border: 2px solid transparent; border-top-color: currentColor; border-radius: 50%; animation: turn 1s linear infinite; }
.stage { display: grid; place-items: center; padding: 20px; border-radius: 20px; background: var(--c-tint); transition: background .5s; }
@keyframes turn { to { transform: rotate(360deg); } }
@media (max-width: 720px) { .split { grid-template-columns: minmax(0, 1fr); } }
</style>
