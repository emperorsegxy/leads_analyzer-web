<script setup lang="ts">
import type { Color } from '#shared/contract'
import type { IconName } from '~/utils/icons'

defineProps<{ icon: IconName, color: Color, title: string, note?: string }>()
</script>

<template>
  <div class="panel-head"><IconTile :icon="icon" :color="color" /><div class="grow"><h2>{{ title }}</h2><p v-if="note" class="muted">{{ note }}</p></div></div>
</template>

<style scoped>
.panel-head { display: flex; align-items: center; gap: 16px; margin-bottom: 24px; }
h2 { font-size: 23px; }
p { max-width: 64ch; margin-top: 4px; }
</style>
