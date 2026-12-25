<script setup lang="ts">
import type { Color, StepResults } from '#shared/contract'

const props = defineProps<{ result: StepResults['qualify'], passMark: number }>()
const colors: Color[] = ['blue', 'violet', 'green', 'amber', 'pink']
const active = ref<number | null>(null)
const pinned = ref<number | null>(null)
const shown = computed(() => active.value ?? pinned.value)
const arcs = computed(() => {
  let start = 0
  return props.result.criteria.map((criterion, i) => {
    const arc = { ...criterion, color: colors[i % colors.length]!, dash: `${Math.max(0, criterion.score - 0.6)} ${100.6 - criterion.score}`, offset: -start }
    start += criterion.score
    return arc
  })
})
const current = computed(() => shown.value === null ? null : arcs.value[shown.value]!)
</script>

<template>
  <div>
    <div class="split">
      <div class="dial">
        <svg viewBox="0 0 42 42" aria-hidden="true">
          <circle cx="21" cy="21" r="15.915" class="base" />
          <g transform="rotate(-90 21 21)"><circle v-for="(arc, i) in arcs" :key="arc.id" cx="21" cy="21" r="15.915" class="arc" :data-color="arc.color" :stroke-dasharray="arc.dash" :stroke-dashoffset="arc.offset" :stroke-width="shown === i ? 6.2 : 5" :opacity="shown === null || shown === i ? 1 : 0.25" :style="{ animationDelay: `${i * 0.1}s` }" /></g>
          <path d="M21 .8v8" class="mark" :transform="`rotate(${passMark * 3.6} 21 21)`" />
        </svg>
        <span><span class="display">{{ current?.score ?? result.total }}</span><span class="small muted">{{ current ? 'of 20' : 'of 100' }}</span></span>
      </div>
      <div class="rows" @mouseleave="active = null">
        <button v-for="(arc, i) in arcs" :key="arc.id" type="button" :aria-pressed="pinned === i" @mouseenter="active = i" @click="pinned = pinned === i ? null : i"><i :data-color="arc.color" /><span class="grow">{{ arc.name }}</span><MeterBar class="bar" :value="arc.score" :max="20" :color="arc.color" /><b>{{ arc.score }}</b></button>
      </div>
    </div>
    <p class="why" role="status">{{ current?.why ?? result.summary }}</p>
  </div>
</template>

<style scoped>
.split { display: flex; align-items: center; gap: 32px; }
.dial { position: relative; display: grid; place-items: center; width: 216px; height: 216px; flex: none; text-align: center; }
svg { position: absolute; inset: 0; fill: none; }
.base { stroke: var(--line); stroke-width: 5; }
.arc { stroke: var(--c-fill); transition: opacity .3s, stroke-width .3s; animation: draw 1.1s var(--ease) backwards; }
.mark { stroke: var(--ink); stroke-width: .8; stroke-linecap: round; }
.dial .display, .dial .small { display: block; }
.dial .display { font-size: 44px; }
.rows { flex: 1; width: 100%; min-width: 0; }
button { display: flex; align-items: center; gap: 10px; width: 100%; min-height: 46px; padding: 0 8px; border: 0; border-radius: 10px; background: none; text-align: left; cursor: pointer; transition: background .2s; }
button:hover, button[aria-pressed="true"] { background: var(--ground); }
i { width: 11px; height: 11px; flex: none; border-radius: 4px; background: var(--c-fill); }
.bar { width: 84px; flex: none; }
b { width: 22px; text-align: right; }
.why { margin-top: 22px; padding: 16px 18px; border-radius: 16px; background: var(--ground); color: var(--ink-soft); }
@keyframes draw { from { stroke-dasharray: 0 100; } }
@media (max-width: 720px) { .split { flex-direction: column; } }
</style>
