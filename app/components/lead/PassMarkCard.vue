<script setup lang="ts">
import type { Color } from '#shared/contract'

defineProps<{ busy?: boolean, action: string }>()
const mark = defineModel<number>({ required: true })
const mood = computed<{ name: string, color: Color }>(() => mark.value < 55 ? { name: 'Relaxed', color: 'green' } : mark.value <= 70 ? { name: 'Balanced', color: 'blue' } : { name: 'Strict', color: 'coral' })
</script>

<template>
  <div class="pass-mark">
    <h2>Pass mark</h2>
    <RingMeter :value="mark" :color="mood.color" :size="156"><span class="number">{{ mark }}</span><BaseChip :color="mood.color">{{ mood.name }}</BaseChip></RingMeter>
    <input v-model.number="mark" type="range" min="30" max="90" step="5" aria-label="Pass mark" :data-color="mood.color">
    <p class="muted">Leads under {{ mark }} stop after scoring, so you don’t pay for the other five steps.</p>
    <button class="btn primary" :disabled="busy"><AppIcon name="play" :size="19" />{{ busy ? 'Starting' : action }}</button>
    <p class="muted small">Takes about 12 minutes. You can close this page.</p>
  </div>
</template>

<style scoped>
.pass-mark { display: grid; justify-items: center; text-align: center; }
h2 { margin-bottom: 12px; }
.number { display: block; font-size: 40px; line-height: 1.2; }
input { width: 100%; height: 44px; margin: 8px 0 4px; accent-color: var(--c); }
.btn { width: 100%; min-height: 54px; margin: 18px 0 12px; font-size: 16px; }
</style>
