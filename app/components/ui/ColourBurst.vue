<script setup lang="ts">
import { COLORS } from '#shared/contract'
</script>

<template>
  <span class="burst" aria-hidden="true"><b v-for="n in 14" :key="n" :data-color="COLORS[n % 7]" :style="{ transform: `rotate(${n * 360 / 14}deg)` }"><i /></b></span>
</template>

<style scoped>
.burst { position: absolute; top: 50%; left: 50%; width: 0; height: 0; pointer-events: none; }
b { position: absolute; }
i { position: absolute; top: -4px; left: -4px; width: 9px; height: 9px; border-radius: 50%; background: var(--c-fill); opacity: 0; animation: burst-out 1.1s cubic-bezier(.12, .8, .3, 1) .1s; }
@keyframes burst-out { from { transform: scale(.4); opacity: 1; } to { transform: translateY(-84px); opacity: 0; } }
</style>
