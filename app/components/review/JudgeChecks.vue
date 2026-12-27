<script setup lang="ts">
import type { JudgedCheck } from '#shared/contract'

/** Lets a person say where the checker got it right or wrong. What they say is kept to improve it. */
const props = defineProps<{ checks: JudgedCheck[], busy: boolean }>()
const emit = defineEmits<{ judge: [check: string, agrees: boolean | null, reason: string] }>()

const showAll = ref(false)
/** Whatever wasn't a plain pass comes first, because that's where a second opinion helps most. */
const first = computed(() => props.checks.filter(c => !c.passed || c.overruled))
const rest = computed(() => props.checks.filter(c => c.passed && !c.overruled))
const shown = computed(() => showAll.value || !first.value.length ? [...first.value, ...rest.value] : first.value)
const answered = computed(() => props.checks.filter(c => c.feedback).length)

const reasons = ref<Record<string, string>>({})
const reasonOf = (c: JudgedCheck) => reasons.value[c.id] ?? c.feedback?.reason ?? ''
/** Pressing the same answer again takes it back. */
function answer(c: JudgedCheck, agrees: boolean) {
  const { [c.id]: _, ...others } = reasons.value
  reasons.value = others
  emit('judge', c.id, c.feedback?.agrees === agrees ? null : agrees, '')
}
const verdict = (c: JudgedCheck) => c.note ? 'Left out' : c.passed ? 'Passed' : 'Missed'
</script>

<template>
  <section class="card judge" aria-labelledby="judge-title">
    <div class="row head"><IconTile icon="check" color="cyan" /><div class="grow"><h2 id="judge-title">Did the checker get it right?</h2><p class="muted">Your answers are saved to improve the agents. They don’t change this email.</p></div><span class="small muted" role="status">{{ answered }} of {{ checks.length }} answered</span></div>
    <TransitionGroup name="list" tag="ul">
      <li v-for="c in shown" :key="c.id">
        <div class="line">
          <div class="grow"><b>{{ c.name }}</b> <BaseChip :color="c.note ? 'amber' : c.passed ? 'green' : 'coral'">{{ verdict(c) }}</BaseChip><p class="why">{{ c.why || c.question }}</p><p v-if="c.overruled" class="small muted">A fixed rule decided this. The checker said it {{ c.passed ? 'missed' : 'passed' }}.</p></div>
          <div class="answers" role="group" :aria-label="`Was the checker right about ${c.name}?`">
            <button type="button" class="btn" :aria-pressed="c.feedback?.agrees === true" data-color="green" :disabled="busy" @click="answer(c, true)"><AppIcon name="tick" :size="17" />Right</button>
            <button type="button" class="btn" :aria-pressed="c.feedback?.agrees === false" data-color="coral" :disabled="busy" @click="answer(c, false)"><AppIcon name="cross" :size="17" />Wrong</button>
          </div>
        </div>
        <Transition name="pop">
          <form v-if="c.feedback?.agrees === false" class="reason" @submit.prevent="emit('judge', c.id, false, reasonOf(c))">
            <label class="label" :for="`why-${c.id}`">What did it get wrong? <span class="muted">Optional</span></label>
            <div class="wrap-row"><input :id="`why-${c.id}`" class="field" maxlength="500" :value="reasonOf(c)" @input="reasons[c.id] = ($event.target as HTMLInputElement).value"><button class="btn" :disabled="busy || reasonOf(c).trim() === c.feedback.reason">{{ c.feedback.reason && reasonOf(c).trim() === c.feedback.reason ? 'Saved' : 'Save' }}</button></div>
          </form>
        </Transition>
      </li>
    </TransitionGroup>
    <button v-if="first.length && rest.length" type="button" class="btn quiet more" :aria-expanded="showAll" @click="showAll = !showAll">{{ showAll ? 'Show fewer' : `Show the ${rest.length} that passed` }}</button>
  </section>
</template>

<style scoped>
.judge { margin-top: 24px; }
.head { flex-wrap: wrap; }
.head .grow { flex-basis: 220px; }
ul { margin: 12px 0 0; padding: 0; list-style: none; }
li { padding: 16px 0; border-top: 1px solid var(--line); }
li:first-child { border-top: 0; }
.line { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 18px; }
.line .grow { flex-basis: 260px; }
.why { margin-top: 5px; color: var(--ink-soft); overflow-wrap: anywhere; }
.answers { display: flex; gap: 8px; }
.answers .btn[aria-pressed="true"] { background: var(--c-tint); color: var(--c); }
.reason { margin-top: 14px; }
.reason .field { flex: 1 1 220px; width: auto; }
.more { margin-left: -18px; }
</style>
