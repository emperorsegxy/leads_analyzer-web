<script setup lang="ts">
import { STEPS } from '#shared/contract'

const props = defineProps<{ done: number, running?: boolean }>()
const label = computed(() => props.running ? `Working on ${STEPS[props.done]?.name ?? 'the last step'}` : `${props.done} of 7 steps finished`)
</script>

<template>
  <span class="strip" role="img" :aria-label="label">
    <i v-for="(step, i) in STEPS" :key="step.id" :data-color="step.color" :class="{ on: i < done, now: running && i === done }" />
  </span>
</template>

<style scoped>
.strip { display: flex; gap: 4px; }
i { flex: 1; height: 7px; border-radius: 9px; background: var(--line); transition: background .4s; }
i.on, i.now { background: var(--c-fill); }
i.now { animation: breathe 1.3s ease-in-out infinite; }
@keyframes breathe { 50% { opacity: .35; } }
</style>
