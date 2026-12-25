<script setup lang="ts">
const props = defineProps<{ score: number | null, passMark?: number }>()
const color = computed(() => props.score === null ? 'grey' : props.score >= (props.passMark ?? 60) ? 'green' : 'amber')
</script>

<template>
  <span class="ring" :data-color="color" role="img" :aria-label="score === null ? 'Not scored yet' : `Scored ${score} of 100`">
    <svg viewBox="0 0 42 42" aria-hidden="true">
      <circle cx="21" cy="21" r="15.915" class="base" />
      <circle v-if="score !== null" cx="21" cy="21" r="15.915" class="arc" :stroke-dasharray="`${score} 100`" />
    </svg>
    <span class="display" aria-hidden="true">{{ score ?? '–' }}</span>
  </span>
</template>

<style scoped>
.ring { position: relative; display: grid; place-items: center; width: 56px; height: 56px; flex: none; }
svg { position: absolute; inset: 0; fill: none; stroke-width: 3.6; stroke-linecap: round; transform: rotate(-90deg); }
.base { stroke: var(--line); }
.arc { stroke: var(--c-fill); animation: draw 1.1s var(--ease) backwards; }
@keyframes draw { from { stroke-dasharray: 0 100; } }
</style>
