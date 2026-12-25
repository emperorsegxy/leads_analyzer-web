<script setup lang="ts">
import type { Color } from '#shared/contract'

withDefaults(defineProps<{ value: number, max?: number, color?: Color | 'grey', size?: number, width?: number }>(), { max: 100, color: 'blue', size: 56, width: 4 })
</script>

<template>
  <span class="ring-meter" :data-color="color" :style="{ width: `${size}px`, height: `${size}px` }">
    <svg viewBox="0 0 42 42" aria-hidden="true" :style="{ strokeWidth: width }">
      <circle cx="21" cy="21" r="15.915" class="ring-base" />
      <circle cx="21" cy="21" r="15.915" class="ring-arc" :stroke-dasharray="`${value / max * 100} 100`" />
    </svg>
    <span class="ring-label"><slot>{{ value }}</slot></span>
  </span>
</template>

<style scoped>
.ring-meter { position: relative; display: inline-grid; place-items: center; flex: none; }
svg { position: absolute; inset: 0; fill: none; stroke-linecap: round; transform: rotate(-90deg); }
.ring-base { stroke: var(--line); }
.ring-arc { stroke: var(--c-fill); transition: stroke-dasharray .8s var(--ease), stroke .4s; animation: ring-draw 1.1s var(--ease) backwards; }
.ring-label { position: relative; font-weight: 600; letter-spacing: -.022em; text-align: center; }
@keyframes ring-draw { from { stroke-dasharray: 0 100; } }
</style>
