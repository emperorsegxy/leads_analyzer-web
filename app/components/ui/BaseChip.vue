<script setup lang="ts">
import type { Color } from '#shared/contract'

withDefaults(defineProps<{ color?: Color | 'grey' }>(), { color: 'grey' })
</script>

<template>
  <span class="chip" :data-color="color"><slot /></span>
</template>

<style scoped>
.chip { display: inline-block; padding: 3px 11px; border-radius: 9px; background: var(--c-tint); color: var(--c); font-size: 13px; font-weight: 500; white-space: nowrap; transition: background .4s, color .4s; }
</style>
