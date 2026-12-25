<script setup lang="ts">
import type { Color } from '#shared/contract'
import type { IconName } from '~/utils/icons'

withDefaults(defineProps<{ icon: IconName, color?: Color | 'grey', size?: number, round?: boolean }>(), { color: 'blue', size: 46 })
</script>

<template>
  <span class="tile" :data-color="color" :style="{ width: `${size}px`, height: `${size}px`, borderRadius: round ? '50%' : `${size * 0.34}px` }">
    <AppIcon :name="icon" :size="Math.round(size * 0.45)" />
  </span>
</template>

<style scoped>
.tile { display: grid; place-items: center; flex: none; background: var(--c-tint); color: var(--c); transition: background .4s, color .4s, transform .45s var(--spring); }
</style>
