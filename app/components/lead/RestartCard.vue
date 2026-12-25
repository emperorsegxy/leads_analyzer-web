<script setup lang="ts">
import type { RerunInput, Run, StepId } from '#shared/contract'
import { STEPS } from '#shared/contract'

const props = defineProps<{ run: Run, busy?: boolean }>()
const emit = defineEmits<{ start: [input: RerunInput] }>()

const points = computed(() => new Map(props.run.startingPoints.map(p => [p.step, p])))
/** The step that needs doing next, or a fresh email when the run got to the end. */
const start = ref<StepId>(props.run.state === 'finished' && points.value.has('write') ? 'write' : props.run.startingPoints.at(-1)?.step ?? 'research')
const at = computed(() => STEPS.findIndex(s => s.id === start.value))
const point = computed(() => points.value.get(start.value))

const score = computed(() => point.value?.score ?? null)
/** A lead that fell short starts at a mark it meets. The slider moves in fives. */
const mark = ref(score.value === null ? props.run.passMark : Math.max(30, Math.min(props.run.passMark, Math.floor(score.value / 5) * 5)))

const kept = computed(() => {
  const replaces = props.run.state === 'finished' ? ' The email you have now is replaced.' : ''
  if (!at.value) return `Everything runs again, with fresh research.${replaces}`
  const names = STEPS.slice(0, at.value).map(s => s.name)
  const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]
  return `Keeps ${list}${point.value?.foundAt ? ` from ${shortTime(point.value.foundAt)}` : ''}. You don’t pay for ${names.length > 1 ? 'those' : 'that'} again.${replaces}`
})
const note = (i: number) => !points.value.has(STEPS[i]!.id) ? `Needs ${STEPS[i - 1]!.name} first` : i < at.value ? 'Kept' : i === at.value ? 'Starts here' : 'Runs again'
</script>

<template>
  <form class="card restart" @submit.prevent="emit('start', { passMark: mark, start })">
    <fieldset>
      <legend>Run again from</legend>
      <div class="steps">
        <span class="thumb" aria-hidden="true" :data-color="STEPS[at]!.color" :style="{ transform: `translateY(${at * 100}%)` }" />
        <label v-for="(step, i) in STEPS" :key="step.id" :data-color="step.color" :class="{ kept: i < at, locked: !points.has(step.id) }">
          <input v-model="start" type="radio" name="start" :value="step.id" :disabled="!points.has(step.id)">
          <span class="dot"><AppIcon :name="i < at ? 'tick' : step.id" :size="19" /></span>
          <span class="step-name">{{ step.name }}</span>
          <span class="small note">{{ note(i) }}</span>
        </label>
      </div>
      <p class="muted" aria-live="polite">{{ kept }}</p>
    </fieldset>
    <PassMarkCard v-model="mark" :busy="busy" :start="start" :score="score" :action="at ? `Start from ${STEPS[at]!.name}` : 'Run from the start'" />
  </form>
</template>

<style scoped>
.restart { display: grid; grid-template-columns: minmax(0, 1fr) 320px; gap: 40px; align-items: center; max-width: 860px; margin: 20px auto 0; padding: 30px; }
fieldset { min-width: 0; margin: 0; padding: 0; border: 0; }
legend { margin-bottom: 14px; padding: 0; font-size: 20px; font-weight: 600; }
.steps { position: relative; display: grid; grid-auto-rows: 52px; margin-bottom: 14px; }
.thumb { position: absolute; top: 0; right: 0; left: 0; height: 52px; border-radius: 16px; background: var(--c-tint); transition: transform .5s var(--ease), background .4s; }
label { position: relative; display: flex; align-items: center; gap: 14px; padding: 0 16px 0 8px; border-radius: 16px; cursor: pointer; }
label:has(:focus-visible) { outline: 2px solid var(--primary); outline-offset: 2px; }
input { position: absolute; inset: 0; margin: 0; opacity: 0; cursor: inherit; }
.dot { display: grid; place-items: center; flex: none; width: 36px; height: 36px; border-radius: 50%; background: var(--c-fill); color: #fff; transition: background .4s, color .4s, transform .35s var(--spring); }
label:not(.locked):hover .dot { transform: scale(1.08); }
.kept .dot { background: var(--c-tint); color: var(--c); }
.step-name { flex: 1; font-weight: 500; }
.note { color: var(--ink-muted); }
label:has(:checked) :is(.step-name, .note) { color: var(--c); }
.locked { cursor: not-allowed; }
.locked .dot { background: var(--grey-tint); color: var(--ink-muted); }
.locked .step-name { color: var(--ink-muted); }
@media (max-width: 860px) { .restart { grid-template-columns: minmax(0, 1fr); gap: 28px; padding: 22px 16px; } }
</style>
