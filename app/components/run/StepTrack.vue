<script setup lang="ts">
import type { Run, StepId } from '#shared/contract'
import { STEPS } from '#shared/contract'

const props = defineProps<{ run: Run }>()
const chosen = defineModel<StepId>({ required: true })
/** The step the marker sits on: the one working now, or the last one finished. */
const at = computed(() => {
  const working = props.run.steps.findIndex(s => s.state === 'working')
  return working >= 0 ? working : Math.max(0, props.run.steps.filter(s => s.state === 'done').length - 1)
})
const describe = (i: number) => {
  const step = props.run.steps[i]!
  return `${STEPS[i]!.name}, ${step.state === 'done' ? step.result : step.state === 'working' ? 'working now' : 'not started'}`
}
</script>

<template>
  <div class="track">
    <div class="rails" aria-hidden="true"><i v-for="(step, i) in STEPS.slice(0, -1)" :key="step.id" :data-color="step.color"><b :style="{ transform: `scaleX(${i < at ? 1 : 0})` }" /></i></div>
    <span class="marker" aria-hidden="true" :class="{ resting: run.state !== 'running' }" :data-color="STEPS[at]!.color" :style="{ left: `${(at + 0.5) / STEPS.length * 100}%` }" />
    <button v-for="(step, i) in STEPS" :key="step.id" type="button" class="stop" :class="run.steps[i]!.state" :data-color="step.color" :aria-label="describe(i)" :aria-pressed="chosen === step.id" @click="chosen = step.id">
      <span class="dot"><AppIcon :name="step.id" :size="22" /></span>
      <span class="name">{{ step.name }}</span>
      <span class="result small muted">{{ run.steps[i]!.state === 'working' ? 'Working' : run.steps[i]!.result }}</span>
    </button>
  </div>
</template>

<style scoped>
.track { --d: 52px; position: relative; display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); }
.rails { position: absolute; top: calc(var(--d) / 2 - 2px); right: 7.143%; left: 7.143%; display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); height: 4px; }
.rails i { background: var(--line); }
.rails b { display: block; height: 100%; background: var(--c-fill); transform-origin: left; transition: transform .8s var(--ease); }
.marker { position: absolute; top: 0; z-index: 1; width: var(--d); height: var(--d); margin-left: calc(var(--d) / -2); border-radius: 50%; background: var(--c); box-shadow: 0 8px 20px rgb(37 58 120 / 24%); transition: left .85s cubic-bezier(.5, -.1, .2, 1.15), background .6s, opacity .4s; }
.marker::before { content: ''; position: absolute; inset: -5px; border: 2px solid var(--c); border-radius: 50%; animation: halo 1.8s ease-out infinite; }
.marker.resting { opacity: 0; }
.stop { position: relative; z-index: 2; display: flex; flex-direction: column; align-items: center; gap: 6px; min-width: 0; padding: 0; border: 0; background: none; text-align: center; cursor: pointer; }
.dot { display: grid; place-items: center; width: var(--d); height: var(--d); border-radius: 50%; background: #f1f4fa; color: #7c88a5; transition: background .4s, color .4s, transform .35s var(--spring); }
.stop:hover .dot { transform: translateY(-2px); }
.done .dot { background: var(--c-tint); color: var(--c); animation: pop .5s var(--spring); }
.working .dot { background: transparent; color: #fff; }
.name { padding: 2px 11px; border-radius: 9px; font-weight: 500; transition: background .2s, color .2s; }
.stop[aria-pressed="true"] .name { background: var(--c-tint); color: var(--c); }
.result { min-height: 20px; }
@keyframes halo { from { transform: scale(.9); opacity: .5; } to { transform: scale(1.3); opacity: 0; } }
@keyframes pop { from { transform: scale(.8); } 60% { transform: scale(1.08); } }
@media (max-width: 860px) {
  .track { --d: 40px; }
  .name, .result { display: none; }
  .stop[aria-pressed="true"]::after { content: ''; width: 6px; height: 6px; border-radius: 50%; background: var(--c); }
}
</style>
