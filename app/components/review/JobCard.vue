<script setup lang="ts">
import type { EmailJob } from '#shared/contract'
import { STEPS } from '#shared/contract'

/** Shows the agents at work on the email someone is looking at. */
const props = defineProps<{ job: EmailJob, seconds: number }>()
const color = computed(() => STEPS.find(s => s.id === props.job.step)!.color)
const copy = computed(() => {
  const { kind, state, step, draft } = props.job
  if (state === 'queued') return props.job.inLine ? { title: 'Waiting for its turn', note: 'It starts by itself when another run finishes.' } : { title: 'Starting the agents', note: 'This usually takes about half a minute.' }
  if (kind === 'check') return { title: 'Checking your wording', note: 'Nine checks on exactly what you wrote. Nothing gets reworded.' }
  if (step === 'write' && kind === 'service') return { title: draft > 1 ? `Trying again, draft ${draft}` : 'Writing a new email', note: 'It leads with the service you picked and uses the research you already have.' }
  if (step === 'write') return { title: draft > 1 ? `Trying again, draft ${draft}` : 'Writing a new draft', note: 'It follows your note and uses the research you already have.' }
  return { title: 'Checking the new draft', note: 'If it misses a check it goes back to the writer, up to three times.' }
})
</script>

<template>
  <section class="card job" :data-color="color" role="status">
    <PanelHead :icon="job.step" :color="color" :title="copy.title" :note="copy.note" />
    <div class="split">
      <AgentList :agents="job.agents" :icon="job.step" />
      <div class="stage"><StepScene :step="job.step" /></div>
    </div>
    <p class="small muted" aria-live="off">{{ clock(seconds) }} in. You can leave this page, it carries on without you.</p>
  </section>
</template>

<style scoped>
.job { margin-top: 24px; }
.split { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 28px; align-items: center; margin-bottom: 18px; }
.stage { display: grid; place-items: center; padding: 14px; border-radius: 20px; background: var(--c-tint); transition: background .5s; }
.stage :deep(svg) { max-width: 190px; }
@media (max-width: 720px) { .split { grid-template-columns: minmax(0, 1fr); } }
</style>
