<script setup lang="ts">
import type { Dashboard } from '#shared/contract'

const props = defineProps<{ steps: Dashboard['funnel'], qualified: Dashboard['qualified'] }>()
const chosen = ref(1)
const widest = computed(() => Math.max(1, ...props.steps.map(s => s.count)))
const rate = computed(() => props.qualified.scored ? Math.round(props.qualified.count / props.qualified.scored * 100) : 0)
</script>

<template>
  <section class="card funnel">
    <h2>From lead to sent email</h2>
    <div class="bars">
      <button v-for="(step, i) in steps" :key="step.name" type="button" :aria-pressed="chosen === i" :style="{ width: `max(150px, ${step.count / widest * 100}%)`, animationDelay: `${i * 0.09}s` }" @click="chosen = i">
        <span>{{ step.name }}</span><span class="display">{{ step.count }}</span>
      </button>
    </div>
    <p class="muted" role="status">{{ steps[chosen]?.note }}</p>
    <div class="rate"><IconTile icon="trophy" color="green" :size="42" round /><span><span class="display">{{ rate }}%</span> <b>qualify</b><span class="muted small">{{ qualified.count }} of the {{ plural(qualified.scored, 'lead') }} scored</span></span></div>
  </section>
</template>

<style scoped>
.funnel { display: flex; flex-direction: column; }
.bars { display: grid; justify-items: center; gap: 6px; margin-top: 20px; }
button { display: flex; align-items: center; justify-content: space-between; height: 54px; padding: 0 18px; border: 0; border-radius: 14px; color: var(--ink); cursor: pointer; animation: widen .7s var(--ease) backwards; transition: transform .25s var(--spring), box-shadow .25s; }
button:hover { transform: scale(1.02); }
button:nth-child(1) { background: var(--primary); color: #fff; }
button:nth-child(2) { background: #8fb0fb; }
button:nth-child(3) { background: #bed1fd; }
button:nth-child(n + 4) { background: #dfe9ff; }
button[aria-pressed="true"] { box-shadow: 0 0 0 2px #fff, 0 0 0 4px var(--ink); }
button .display { font-size: 18px; }
p { min-height: 46px; margin: 16px 0 18px; text-align: center; }
.rate { display: flex; align-items: center; gap: 14px; margin-top: auto; padding: 16px 18px; border-radius: 16px; background: var(--ground); }
.rate .display { font-size: 22px; }
.rate .small { display: block; }
@keyframes widen { from { opacity: 0; transform: scaleX(.6); } }
</style>
