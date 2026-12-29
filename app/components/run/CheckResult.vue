<script setup lang="ts">
import type { StepResults } from '#shared/contract'
import { COLORS } from '#shared/contract'

const props = defineProps<{ result: StepResults['check'] }>()
const options = computed(() => props.result.drafts.map(d => ({ value: String(d.number), name: `Draft ${d.number}` })))
const chosen = ref<string | null>(options.value.at(-1)?.value ?? null)
const checks = computed(() => props.result.drafts.find(d => String(d.number) === chosen.value)?.checks ?? [])
const missed = computed(() => checks.value.filter(c => !c.passed && !c.note).length)
const reasons = computed(() => missedReasons(checks.value))
const passed = computed(() => checks.value.filter(c => c.passed).length)
</script>

<template>
  <div>
    <div class="top"><ChoicePills v-if="options.length > 1" v-model="chosen" label="Draft" :options="options" class="pick" /><span class="muted" role="status">{{ missed ? `Missed ${missed} of ${checks.length}` : passed < checks.length ? `Passed ${passed} of ${checks.length}` : `Passed all ${checks.length}` }}</span></div>
    <div class="checks">
      <article v-for="(check, i) in checks" :key="check.id" :class="{ missed: !check.passed && !check.note, open: check.note }">
        <span v-if="check.note" class="none" aria-hidden="true"><AppIcon name="clock" :size="26" /></span>
        <RingMeter v-else :value="check.score" :max="10" :color="check.passed ? COLORS[(i * 3) % COLORS.length] : 'coral'" :size="62" /><b>{{ check.name }}</b><span class="small muted">{{ check.note ?? check.question }}</span><BaseChip :color="check.passed ? 'green' : check.note ? 'amber' : 'coral'">{{ check.passed ? 'Passed' : check.note ? 'Left out' : 'Missed' }}</BaseChip>
      </article>
    </div>
    <section v-if="reasons.length" class="reasons" aria-label="Why it missed">
      <h3>Why it missed</h3>
      <dl><template v-for="reason in reasons" :key="reason.names"><dt>{{ reason.names }}</dt><dd>{{ reason.why }}</dd></template></dl>
    </section>
  </div>
</template>

<style scoped>
.top { display: flex; flex-wrap: wrap; align-items: center; gap: 16px; margin-bottom: 18px; }
.pick { min-width: min(260px, 100%); }
.checks { display: grid; grid-template-columns: repeat(auto-fit, minmax(134px, 1fr)); gap: 12px; }
article { display: grid; justify-items: center; align-content: start; padding: 18px 12px; border: 1px solid #e6ebf5; border-radius: 18px; text-align: center; transition: background .35s, border-color .35s; }
article b { margin-top: 10px; }
article :deep(.chip) { margin-top: 8px; }
.missed { border-color: transparent; background: #fff1f1; }
.open { border-color: transparent; background: var(--amber-tint); }
.reasons { margin-top: 18px; padding: 18px 20px; border-radius: 18px; background: #fff1f1; }
.reasons h3 { margin: 0 0 10px; font-size: 1rem; }
.reasons dl { margin: 0; }
.reasons dt { font-weight: 600; }
.reasons dd { margin: 2px 0 0; color: var(--ink-soft); overflow-wrap: anywhere; }
.reasons dd + dt { margin-top: 14px; }
.none { display: grid; place-items: center; width: 62px; height: 62px; border-radius: 50%; background: #fff; color: var(--amber); }
</style>
