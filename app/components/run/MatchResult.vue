<script setup lang="ts">
import type { Color, StepResults } from '#shared/contract'

const props = defineProps<{ result: StepResults['match'], pain?: string }>()
const colors: Color[] = ['green', 'violet', 'amber', 'blue']
const all = computed(() => [props.result.best, ...props.result.others])
</script>

<template>
  <div>
    <div class="pair">
      <div class="side pain"><IconTile icon="pains" color="coral" class="white" /><b>Their pain</b><p>{{ pain }}</p></div>
      <span class="joint" aria-hidden="true"><AppIcon name="link" :size="21" /></span>
      <div class="side fix"><IconTile icon="match" color="green" class="white" /><b>{{ result.best.name }}</b><p>{{ result.best.why }}</p></div>
    </div>
    <div class="options">
      <article v-for="(service, i) in all" :key="service.name"><div class="row"><RingMeter :value="service.fit" :max="10" :color="colors[i % colors.length]" :size="54" :width="4.4" /><span class="grow"><b>{{ service.name }}</b><span class="small muted">Fit {{ service.fit }}, impact {{ service.impact }}</span></span></div><p v-if="i" class="small muted">{{ service.why }}</p></article>
    </div>
    <template v-if="result.avoided.length"><h3>Kept out of the email</h3><div class="wrap-row"><BaseChip v-for="name in result.avoided" :key="name">{{ name }}</BaseChip></div><p class="muted">{{ result.avoidedWhy }}</p></template>
  </div>
</template>

<style scoped>
.pair { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); }
.side { padding: 22px; border-radius: 20px; }
.side p { margin-top: 4px; color: var(--ink-soft); }
.side b { display: block; margin-top: 14px; }
.pain { background: var(--coral-tint); animation: from-left .7s var(--ease) backwards; }
.fix { background: var(--green-tint); animation: from-right .7s var(--ease) backwards; }
.tile.white { background: #fff; }
.joint { z-index: 1; display: grid; place-items: center; align-self: center; width: 46px; height: 46px; margin: 0 -14px; border: 4px solid #fff; border-radius: 50%; background: var(--ink); color: #fff; animation: snap .9s .25s var(--spring) backwards; }
.options { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 14px; margin-top: 14px; }
article { padding: 18px; border: 1px solid #e6ebf5; border-radius: 18px; }
article b, article .grow .small { display: block; }
article p { margin-top: 12px; }
h3 { margin: 24px 0 10px; font-size: 16px; }
h3 ~ p { margin-top: 10px; }
@keyframes from-left { from { opacity: 0; transform: translateX(-14px); } }
@keyframes from-right { from { opacity: 0; transform: translateX(14px); } }
@keyframes snap { from { transform: scale(0) rotate(-90deg); } }
@media (max-width: 720px) { .pair { grid-template-columns: minmax(0, 1fr); } .joint { justify-self: center; margin: -10px 0; } }
</style>
