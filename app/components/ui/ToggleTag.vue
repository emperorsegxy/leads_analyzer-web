<script setup lang="ts">
import type { Color } from '#shared/contract'

withDefaults(defineProps<{ on: boolean, color?: Color, plain?: boolean }>(), { color: 'blue' })
</script>

<template>
  <button type="button" class="tag" :data-color="on ? color : 'grey'" :aria-pressed="on">
    <AppIcon v-if="!plain" :name="on ? 'tick' : 'plus'" :size="15" /><slot />
  </button>
</template>

<style scoped>
.tag { display: inline-flex; align-items: center; gap: 7px; min-height: 40px; padding: 0 13px; border: 0; border-radius: 12px; background: var(--c-tint); color: var(--c); font-size: 13px; font-weight: 500; cursor: pointer; transition: background .35s, color .35s, transform .35s var(--spring); }
.tag:active { transform: scale(.94); }
</style>
