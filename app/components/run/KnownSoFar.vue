<script setup lang="ts">
import type { StepId, StepProgress } from '#shared/contract'
import { STEPS } from '#shared/contract'

const props = defineProps<{ steps: StepProgress[] }>()
defineEmits<{ open: [step: StepId] }>()
const done = computed(() => props.steps.flatMap((step, i) => step.state === 'done' ? [{ ...step, color: STEPS[i]!.color }] : []))
const short = (s: number) => s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`
</script>

<template>
  <aside class="card">
    <h2>What we know so far</h2>
    <p v-if="!done.length" class="muted">Findings land here as each step finishes.</p>
    <TransitionGroup tag="ul" name="list"><li v-for="step in done" :key="step.id"><button type="button" @click="$emit('open', step.id)"><IconTile :icon="step.id" :color="step.color" :size="36" /><span class="grow">{{ step.finding }}</span><span v-if="step.seconds !== null" class="small muted time">{{ step.reused && !step.seconds ? 'Kept' : short(step.seconds) }}</span></button></li></TransitionGroup>
  </aside>
</template>

<style scoped>
h2 { margin-bottom: 10px; }
ul { margin: 0 -8px; padding: 0; list-style: none; }
button { display: flex; align-items: center; gap: 10px; width: 100%; padding: 9px 8px; border: 0; border-radius: 12px; background: none; line-height: 1.35; text-align: left; cursor: pointer; transition: background .2s; }
button:hover { background: var(--ground); }
.time { white-space: nowrap; }
</style>
