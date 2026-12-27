<script setup lang="ts">
import type { RerunInput, Run, RunSummary, StepId } from '#shared/contract'
import { STEPS } from '#shared/contract'

const route = useRoute()
const id = String(route.params.id)
const { allowed } = useWorkspace()
const { show } = useToast()
const { ready, run: latest, error, refresh, live, seconds } = useRun(id)
await ready

/** An earlier run, opened from the history to read. */
const past = ref<Run | null>(null)
const run = computed(() => past.value ?? latest.value)
const { data: runs, refresh: refreshRuns } = await useFetch<RunSummary[]>(`/api/leads/${id}/runs`, { key: `runs-${id}`, default: () => [] })
watch(() => latest.value?.state, () => refreshRuns())
const pastDate = computed(() => runs.value.find(r => r.id === past.value?.id)?.startedAt)
async function openRun(wanted?: string) {
  try {
    past.value = wanted && wanted !== latest.value?.id ? await $fetch<Run>(`/api/leads/${id}/runs/${wanted}`) : null
    picked.value = null
  }
  catch (problem) { show(errorText(problem)) }
}
// In the address, so Back returns to the latest run.
const showRun = (summary?: RunSummary) => navigateTo({ query: summary && summary.id !== latest.value?.id ? { run: summary.id } : {} })
onMounted(() => watch(() => route.query.run, wanted => openRun(wanted ? String(wanted) : undefined), { immediate: !!route.query.run }))

const working = computed(() => run.value?.steps.find(s => s.state === 'working')?.id)
const lastDone = computed(() => run.value?.steps.findLast(s => s.state === 'done')?.id)
/** Follows the live step until someone picks another one. */
const picked = ref<StepId | null>(null)
const chosen = computed<StepId>({
  get: () => picked.value ?? working.value ?? lastDone.value ?? 'research',
  set: step => (picked.value = step === working.value ? null : step),
})
const index = computed(() => STEPS.findIndex(s => s.id === chosen.value))
const step = computed(() => run.value!.steps[index.value]!)
const color = computed(() => STEPS[index.value]!.color)
const results = computed(() => run.value!.results)

const status = computed(() => {
  if (!run.value) return ''
  const time = clock(past.value ? past.value.seconds : seconds.value)
  return { queued: run.value.inLine ? 'Waiting for its turn' : 'Starting', running: `${time} in`, stopped: `Stopped after scoring, ${time}`, finished: `Finished in ${time}`, failed: 'Something went wrong' }[run.value.state]
})
/** For a step that has nothing to show. */
const idle = computed(() => {
  const name = STEPS[index.value]!.name
  if (run.value!.state === 'stopped') return { title: `${name} wasn’t needed`, note: 'The run stopped after scoring.', back: 'See the score' }
  if (run.value!.state === 'failed') return { title: `${name} didn’t finish`, note: 'The run ended before this step was done.', back: null }
  if (!index.value) return run.value!.inLine ? { title: 'This lead is next in line', note: 'It starts by itself when another run finishes.', back: null } : { title: 'Starting the agents', note: 'This usually takes about half a minute.', back: null }
  return { title: `${name} hasn’t started`, note: `It begins when ${STEPS[index.value - 1]!.name} is finished.`, back: 'Go to the live step' }
})
const head = computed<{ title: string, note?: string }>(() => {
  const r = results.value
  const gap = (r.qualify?.total ?? 0) - run.value!.passMark
  const kept = r.write?.drafts.find(d => d.kept)?.number
  const checks = r.check?.drafts.at(-1)?.checks ?? []
  const missed = checks.filter(c => !c.passed && !c.note).length
  const passed = checks.filter(c => c.passed).length
  return {
    research: { title: r.research?.headline ?? '', note: 'Tap a bubble to see what happened and where we found it.' },
    qualify: { title: gap >= 0 ? `Qualified, ${plural(gap, 'point')} over your pass mark` : `Not a fit, ${plural(-gap, 'point')} under your pass mark`, note: 'The dark line marks your pass mark. Pick a row to see why it scored that way.' },
    pains: { title: `${plural(r.pains?.items.length ?? 0, 'thing')} probably hurting them`, note: '“Seen” comes straight from a source. “Inferred” was worked out by the agents, so the email treats it as a possibility.' },
    rank: { title: 'Lead with the one that hurts and that you can fix', note: 'Bubbles are numbered by priority. Tap one to compare.' },
    match: { title: `The email leads with ${r.match?.best.name}`, note: 'Picked from the 3GS catalogue for this pain. “Suits them” is about the company, so it can differ from how well a service fixes the pain.' },
    write: { title: `Draft ${kept} was kept`, note: 'Every draft is marked up before it’s checked.' },
    check: { title: missed ? `The last draft missed ${plural(missed, 'check')}` : passed < checks.length ? `The last draft passed ${passed} of ${checks.length} checks` : 'The last draft passed every check', note: !missed && passed < checks.length ? 'Research found no dated reason to write now, so the email doesn’t claim one.' : 'Each check is scored out of 10.' },
  }[chosen.value]
})

const canChoose = computed(() => !past.value && run.value!.state === 'finished' && run.value!.lead.status !== 'sent' && allowed('edit'))
const choosing = ref(false)
/** The email screen shows the new one being written. */
async function leadWith(name: string) {
  choosing.value = true
  try {
    await $fetch(`/api/leads/${id}/email/service`, { method: 'POST', body: { name } })
    clearNuxtData(`email-${id}`)
    await navigateTo(`/leads/${id}/review`)
  }
  catch (problem) { show(errorText(problem)) }
  finally { choosing.value = false }
}

const canChange = computed(() => !past.value && !live.value && run.value?.lead.status !== 'sent' && allowed('research'))
const typed = useTypedDetails()
const changing = ref<'run' | 'details' | null>(route.query.edit ? 'details' : null)
const toggle = (what: 'run' | 'details') => (changing.value = changing.value === what ? null : what)
onBeforeUnmount(() => (typed.value = null))

const restarting = ref(false)
async function save(change: () => Promise<unknown>) {
  restarting.value = true
  try {
    await change()
    clearNuxtData(`email-${id}`)
    changing.value = typed.value = null
  }
  catch (problem) { show(errorText(problem)) }
  finally { restarting.value = false }
}
const runAgain = (body: RerunInput) => save(async () => {
  latest.value = await $fetch(`/api/leads/${id}/run`, { method: 'POST', body })
  picked.value = null
  await refreshRuns()
})
const correctAddress = (email: string) => save(async () => {
  await $fetch(`/api/leads/${id}/address`, { method: 'PUT', body: { email } })
  await Promise.all([refresh(), refreshRuns()])
  show('Address saved')
})
</script>

<template>
  <main>
    <div v-if="error || !run" class="card missing"><h1>{{ error?.statusCode === 404 ? 'That lead isn’t here' : 'The run didn’t load' }}</h1><p class="muted">{{ errorText(error) }}</p><div class="wrap-row"><button type="button" class="btn primary" @click="refresh()">Try again</button><NuxtLink to="/leads" class="btn">All leads</NuxtLink></div></div>
    <template v-else>
      <section class="card band">
        <div class="top">
          <div class="row"><UserAvatar :name="run.lead.company" color="blue" :size="52" class="square" /><div><h1>{{ run.lead.company }}</h1><p class="muted">{{ run.contact.name }}, {{ run.contact.title }}</p></div></div>
          <div class="actions">
            <span class="muted status" role="status">{{ status }}</span>
            <template v-if="canChange"><button type="button" class="btn" :aria-expanded="changing === 'details'" @click="toggle('details')"><AppIcon name="write" :size="17" />Edit details</button><button type="button" class="btn" :class="{ primary: run.state !== 'finished' }" :aria-expanded="changing === 'run'" @click="toggle('run')"><AppIcon name="retry" :size="17" />Run again</button></template>
            <span v-if="!past && run.state === 'finished'" class="celebrate"><ColourBurst /><NuxtLink :to="`/leads/${id}/review`" class="btn primary"><AppIcon name="mail" :size="19" />{{ run.lead.status === 'sent' ? 'See the email' : 'Review the email' }}</NuxtLink></span>
          </div>
        </div>
        <StepTrack v-model="chosen" :run="run" />
        <p v-if="run.problem" class="problem" role="alert">{{ run.problem }}</p>
      </section>

      <Transition name="pop"><p v-if="past" class="earlier" role="status"><AppIcon name="clock" :size="20" /><span class="grow">This is an earlier run{{ pastDate ? ` from ${shortTime(pastDate)}` : '' }}. It’s here to read.</span><button type="button" class="btn" @click="showRun()">Back to the latest</button></p></Transition>
      <Transition name="pop" mode="out-in">
        <RestartCard v-if="canChange && changing === 'run'" :run="run" :busy="restarting" @start="runAgain" />
        <EditDetails v-else-if="canChange && changing === 'details'" :run="run" :typed="typed" :busy="restarting" @start="runAgain" @address="correctAddress" @close="changing = null" />
      </Transition>

      <div class="cols">
        <section class="card panel">
          <Transition name="swap" mode="out-in">
            <WorkingPanel v-if="step.state === 'working'" :key="`working-${step.id}`" :step="step" :color="color" :company="run.lead.company" />
            <div v-else-if="step.state === 'waiting'" :key="`waiting-${step.id}`" class="waiting"><IconTile :icon="step.id" :color="color" :size="72" /><h2>{{ idle.title }}</h2><p class="muted">{{ idle.note }}</p><button v-if="idle.back" type="button" class="btn" @click="picked = null">{{ idle.back }}</button></div>
            <div v-else :key="step.id">
              <PanelHead :icon="step.id" :color="color" :title="head.title" :note="step.reused ? `Kept from an earlier run. ${head.note}` : head.note" />
              <ResearchResult v-if="step.id === 'research' && results.research" :result="results.research" />
              <QualifyResult v-else-if="step.id === 'qualify' && results.qualify" :result="results.qualify" :pass-mark="run.passMark" />
              <PainsResult v-else-if="step.id === 'pains' && results.pains" :result="results.pains" :ranked="results.rank?.items" />
              <RankResult v-else-if="step.id === 'rank' && results.rank && results.pains" :result="results.rank" :pains="results.pains" />
              <MatchResult v-else-if="step.id === 'match' && results.match" :result="results.match" :pains="results.pains?.items" :can-choose="canChoose" :busy="choosing" @choose="leadWith" />
              <WriteResult v-else-if="step.id === 'write' && results.write" :result="results.write" />
              <CheckResult v-else-if="step.id === 'check' && results.check" :key="results.check.drafts.length" :result="results.check" />
            </div>
          </Transition>
        </section>
        <div class="side"><KnownSoFar :steps="run.steps" @open="chosen = $event" /><RunHistory v-if="runs.length > 1" :runs="runs" :open="run.id" @open="showRun" /></div>
      </div>
      <SampleNote v-if="run.sample" />
    </template>
  </main>
</template>

<style scoped>
.missing { display: grid; gap: 14px; margin-top: 24px; }
.band { padding: 28px 30px 24px; }
.top { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 18px; margin-bottom: 32px; }
h1 { font-size: 26px; }
.avatar.square { border-radius: 17px; }
.actions { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
.celebrate { position: relative; }
.celebrate .btn { position: relative; }
.problem { margin-top: 20px; padding: 14px 18px; border-radius: 16px; background: var(--coral-tint); color: var(--coral); }
.cols { display: grid; grid-template-columns: minmax(0, 1fr) 320px; gap: 24px; align-items: start; margin-top: 24px; }
.side { display: grid; gap: 24px; min-width: 0; }
.earlier { display: flex; flex-wrap: wrap; align-items: center; gap: 14px; margin-top: 20px; padding: 14px 16px 14px 22px; border-radius: 20px; background: var(--amber-tint); color: var(--ink-soft); }
.earlier svg { flex: none; color: var(--amber); }
.earlier .btn { background: var(--surface); }
.panel { min-height: 380px; padding: 32px; }
.waiting { display: grid; justify-items: center; align-content: center; gap: 6px; min-height: 316px; text-align: center; }
.waiting h2 { margin-top: 12px; font-size: 20px; }
.waiting .btn { margin-top: 14px; }
.swap-enter-active { transition: opacity .3s, transform .45s var(--ease); }
.swap-leave-active { transition: opacity .12s; }
.swap-enter-from { opacity: 0; transform: translateY(10px); }
.swap-leave-to { opacity: 0; }
@media (max-width: 980px) { .cols { grid-template-columns: minmax(0, 1fr); } .status { flex-basis: 100%; } }
@media (max-width: 720px) { .top, .actions, .celebrate .btn { width: 100%; } .actions .btn, .celebrate { flex: 1 1 auto; } .band { padding: 20px 14px; } .panel { padding: 22px 18px; } }
</style>
