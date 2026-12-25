<script setup lang="ts">
import type { Color, Dashboard } from '#shared/contract'
import { COLORS } from '#shared/contract'

const props = defineProps<{ offers: Dashboard['offers'] }>()
const palette: (Color | 'grey')[] = ['blue', 'green', 'amber', 'violet', 'pink', 'cyan']
const active = ref<number | null>(null)
const total = computed(() => props.offers.reduce((sum, o) => sum + o.count, 0))
const slices = computed(() => {
  let start = 0
  return props.offers.map((offer, i) => {
    const share = total.value ? offer.count / total.value * 100 : 0
    const slice = { ...offer, color: offer.name === 'Others' ? 'grey' as const : palette[i % COLORS.length] ?? 'grey', dash: `${Math.max(0, share - 1)} ${101 - share}`, offset: -start }
    start += share
    return slice
  })
})
const centre = computed(() => active.value === null ? { count: total.value, label: 'leads matched' } : { count: slices.value[active.value]!.count, label: `of ${total.value} leads` })
</script>

<template>
  <section class="card">
    <h2>What we’re offering</h2>
    <div class="body">
      <div class="donut" aria-hidden="true">
        <svg viewBox="0 0 42 42"><circle v-for="(slice, i) in slices" :key="slice.name" :data-color="slice.color" cx="21" cy="21" r="15.915" :stroke-width="active === i ? 6.4 : 5.2" :opacity="active === null || active === i ? 1 : 0.25" :stroke-dasharray="slice.dash" :stroke-dashoffset="slice.offset" /></svg>
        <span><span class="display">{{ centre.count }}</span><span class="muted small">{{ centre.label }}</span></span>
      </div>
      <div class="legend" @mouseleave="active = null">
        <button v-for="(slice, i) in slices" :key="slice.name" type="button" :data-color="slice.color" :aria-pressed="active === i" @mouseenter="active = i" @focus="active = i" @blur="active = null" @click="active = i">
          <i />{{ slice.name }}<b>{{ slice.count }}</b>
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.body { display: flex; align-items: center; gap: 20px; margin-top: 18px; }
.donut { position: relative; display: grid; place-items: center; width: 152px; height: 152px; flex: none; text-align: center; }
svg { position: absolute; inset: 0; fill: none; transform: rotate(-90deg); }
circle { stroke: var(--c-fill); transition: opacity .25s, stroke-width .25s; }
.donut .display, .donut .small { display: block; }
.donut .display { font-size: 26px; }
.legend { flex: 1; min-width: 0; width: 100%; }
button { display: flex; align-items: center; gap: 10px; width: 100%; min-height: 40px; padding: 0 8px; border: 0; border-radius: 10px; background: none; text-align: left; cursor: pointer; transition: background .2s; }
button:hover { background: var(--ground); }
i { width: 9px; height: 9px; border-radius: 50%; background: var(--c-fill); }
b { margin-left: auto; }
@media (max-width: 720px) { .body { flex-direction: column; } }
</style>
