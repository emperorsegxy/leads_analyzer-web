<script setup lang="ts">
import type { Color } from '#shared/contract'

withDefaults(defineProps<{ value: number, max?: number, color?: Color | 'grey' }>(), { max: 10, color: 'blue' })
</script>

<template>
  <span class="meter" :data-color="color" aria-hidden="true"><i :style="{ width: `${value / max * 100}%` }" /></span>
</template>

<style scoped>
.meter { display: block; height: 6px; border-radius: 9px; background: var(--line); overflow: hidden; }
i { display: block; height: 100%; border-radius: 9px; background: var(--c-fill); transform-origin: left; transition: width .6s var(--ease); animation: meter-grow .9s var(--ease) backwards; }
@keyframes meter-grow { from { transform: scaleX(0); } }
</style>
