<script setup lang="ts">
import type { IconName } from '~/utils/icons'

withDefaults(defineProps<{ name: IconName, size?: number }>(), { size: 20 })
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 24 24" aria-hidden="true"><path :d="icons[name]" /></svg>
</template>

<style scoped>
svg { flex: none; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
</style>
