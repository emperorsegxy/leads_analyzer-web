<script setup lang="ts">
import type { Color } from '#shared/contract'

withDefaults(defineProps<{ name: string, color?: Color | 'grey', size?: number, online?: boolean }>(), { color: 'grey', size: 44, online: undefined })
</script>

<template>
  <span class="avatar" :data-color="color" :style="{ width: `${size}px`, height: `${size}px`, fontSize: `${Math.max(11, size * 0.32)}px` }" aria-hidden="true">
    {{ initials(name) }}<i v-if="online !== undefined" :class="{ on: online }" />
  </span>
</template>

<style scoped>
.avatar { position: relative; display: inline-grid; place-items: center; flex: none; border-radius: 50%; background: var(--c-tint); color: var(--c); font-weight: 600; }
i { position: absolute; right: 0; bottom: 0; width: 12px; height: 12px; border: 2.5px solid #fff; border-radius: 50%; background: var(--grey-fill); }
i.on { background: var(--green-fill); }
</style>
