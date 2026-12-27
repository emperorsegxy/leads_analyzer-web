<script setup lang="ts">
import type { Color, EmailLine, Review } from '#shared/contract'

const id = String(useRoute().params.id)
const { ready, me, allowed } = useWorkspace()
const { session } = useUserSession()
const { show } = useToast()
const { ready: loaded, review, error, refresh, job, seconds } = useReview(id)
await Promise.all([ready, loaded])

const chosenId = ref<string | null>(null)
const line = computed(() => review.value?.lines.find(l => l.id === chosenId.value) ?? review.value?.lines[0])
const paragraphs = computed(() => {
  const groups = new Map<number, EmailLine[]>()
  for (const l of review.value?.lines ?? []) groups.set(l.paragraph, [...groups.get(l.paragraph) ?? [], l])
  return [...groups.values()]
})
/** Underlined in the colour of the step the line grew out of. */
const colorOf = (l: EmailLine): Color => ({ signal: 'blue', source: 'blue', pain: 'coral', service: 'green', ask: 'pink', yours: 'amber' } as const)[l.trail[0]?.kind ?? 'ask']

const mode = ref<'read' | 'edit' | 'rewrite'>('read')
const draft = ref<{ id: string, text: string, removed: boolean }[]>([])
const subject = ref('')
const kept = computed(() => draft.value.filter(l => !l.removed))
const note = ref('')
const ideas = ['Make it shorter', 'Warmer opening', 'Try another hook']
const busy = ref(false)
const confirmed = ref<string[]>([])
const tick = (item: string, on: boolean) => (confirmed.value = on ? [...confirmed.value, item] : confirmed.value.filter(c => c !== item))

/** Moves the keyboard, and the screen, to what just opened. On a phone the editor is far above its button. */
const subjectField = useTemplateRef<HTMLInputElement>('subjectField')
const noteField = useTemplateRef<HTMLTextAreaElement>('noteField')
const editButton = useTemplateRef<HTMLButtonElement>('editButton')
watch(mode, async (now, before) => {
  await nextTick()
  if (now === 'edit') subjectField.value?.focus()
  else if (now === 'rewrite') noteField.value?.focus()
  else if (before === 'edit') editButton.value?.focus({ preventScroll: true })
})

async function run<T>(work: () => Promise<T>) {
  busy.value = true
  try { return await work() }
  catch (problem) { show(errorText(problem)) }
  finally { busy.value = false }
}
function edit() {
  draft.value = review.value!.lines.map(({ id, text }) => ({ id, text, removed: false }))
  subject.value = review.value!.subject
  mode.value = 'edit'
}
const save = () => run(async () => {
  review.value = await $fetch<Review>(`/api/leads/${id}/email`, { method: 'PUT', body: { subject: subject.value, lines: kept.value.map(({ id, text }) => ({ id, text })) } })
  mode.value = 'read'
})
const check = () => run(async () => {
  review.value = await $fetch<Review>(`/api/leads/${id}/email/check`, { method: 'POST' })
})
const rewrite = () => run(async () => {
  review.value = await $fetch<Review>(`/api/leads/${id}/email/rewrite`, { method: 'POST', body: { note: note.value } })
  mode.value = 'read'
})
const judge = (check: string, agrees: boolean | null, reason: string) => run(async () => {
  review.value = await $fetch<Review>(`/api/leads/${id}/email/feedback`, { method: 'PUT', body: { draft: review.value!.draft, check, agrees, reason } })
})
/** Goes up when the agents hand the email back, so it settles in again. */
const version = ref(0)
watch(job, (now, before) => {
  if (now || !before || !review.value) return
  version.value++
  chosenId.value = null
  clearNuxtData(`run-${id}`)
  if (review.value.problem) return
  const what = before.kind === 'check' ? 'Your wording' : 'The new draft'
  show(review.value.checks === 'passed' ? `${what}: ${checksPassed(review.value).toLowerCase()}` : `${what} missed ${review.value.failedChecks.join(', ')}`)
  if (before.kind === 'rewrite') note.value = ''
})

const mailbox = computed(() => me.value?.mailbox)
const mailProviders = computed(() => session.value?.provider === 'google' ? ['google'] as const : session.value?.provider === 'microsoft' ? ['microsoft'] as const : ['google', 'microsoft'] as const)
const connect = (provider: string) => navigateTo({ path: `/connect/${provider}`, query: { back: `/leads/${id}/review` } }, { external: true })

const blocker = computed(() => {
  const r = review.value
  if (!r) return ' '
  if (r.job) return 'Wait for the agents to finish.'
  if (mode.value === 'edit') return 'Save or cancel your changes first.'
  if (mode.value === 'rewrite') return 'Send your request to the writer first, or close it.'
  if (r.checks === 'stale') return 'Check the new wording first.'
  if (r.checks === 'failed') return 'Fix what failed, then check it again.'
  if (!mailbox.value) return 'Connect your mailbox first.'
  return r.confirmations.every(c => confirmed.value.includes(c.id)) ? '' : 'Confirm everything above to send.'
})

// Nothing leaves this page until the countdown ends, so Undo and leaving the page both really stop it.
const left = ref(0)
let timer: ReturnType<typeof setInterval> | undefined
const undo = () => { clearInterval(timer); left.value = 0 }
function send() {
  if (blocker.value || left.value) return
  left.value = 5
  timer = setInterval(async () => {
    if (--left.value > 0) return
    undo()
    leaving.value = true
    await new Promise(resolve => setTimeout(resolve, 700))
    const sent = await run(() => $fetch<Review>(`/api/leads/${id}/email/send`, { method: 'POST', body: { confirmed: confirmed.value } }))
    leaving.value = false
    if (sent) review.value = sent
  }, 1000)
}
const leaving = ref(false)
onBeforeUnmount(undo)

const route = useRoute()
onMounted(() => {
  const news = mailboxNews[route.query.mailbox as string]
  if (!news) return
  show(news)
  navigateTo(route.path, { replace: true })
})
</script>

<template>
  <main>
    <NuxtLink :to="`/leads/${id}`" class="btn quiet back"><AppIcon name="back" :size="17" />Back to the run</NuxtLink>
    <div v-if="error || !review" class="card missing"><h1>No email to review yet</h1><p class="muted">{{ errorText(error) }}</p><div class="wrap-row"><NuxtLink :to="`/leads/${id}`" class="btn primary">See the run</NuxtLink><button type="button" class="btn" @click="refresh()">Try again</button></div></div>
    <template v-else>
      <section v-if="review.sentAt" class="card sent">
        <span class="plane"><ColourBurst /><IconTile icon="plane" :size="88" class="solid" /></span>
        <h1>Sent to {{ review.to.name }}</h1><p class="muted">{{ longDate(review.sentAt) }}</p>
        <NuxtLink to="/" class="btn primary">Back to dashboard</NuxtLink>
      </section>
      <h1 v-else>Read it before it goes</h1>

      <div class="cols">
        <article class="card letter" :class="{ leaving, working: job }">
          <header><UserAvatar :name="review.to.name" color="pink" :size="46" /><div class="grow"><b>{{ review.subject }}</b><span class="small muted">{{ mailbox ? `From ${mailbox.email} to ` : 'To ' }}{{ review.to.name }}, {{ review.to.email }}</span></div><BaseChip :color="review.checks === 'passed' ? 'green' : review.checks === 'stale' ? 'amber' : 'coral'">{{ { passed: checksPassed(review), stale: 'Needs checking', failed: `Missed ${review.failedChecks.join(', ')}` }[review.checks] }}</BaseChip></header>
          <form v-if="mode === 'edit'" class="editing" @submit.prevent="save">
            <label class="label">Subject<input ref="subjectField" v-model="subject" class="field" maxlength="200" required></label>
            <div v-for="(l, i) in draft" :key="l.id" class="line" :class="{ removed: l.removed }">
              <textarea v-model="l.text" class="field" :rows="Math.ceil(l.text.length / 60) || 1" maxlength="1000" :aria-label="`Line ${i + 1}`" :disabled="l.removed" required />
              <button type="button" class="btn quiet" :aria-label="`${l.removed ? 'Put back' : 'Remove'} line ${i + 1}`" @click="l.removed = !l.removed"><AppIcon :name="l.removed ? 'retry' : 'cross'" :size="17" /></button>
            </div>
            <div class="wrap-row"><button class="btn primary" :disabled="busy || !subject.trim() || !kept.length || kept.some(l => !l.text.trim())">Save changes</button><button type="button" class="btn" @click="mode = 'read'">Cancel</button></div></form>
          <div v-else :key="version" class="body" :class="{ settled: version }">
            <p>{{ review.greeting }}</p>
            <p v-for="(group, i) in paragraphs" :key="i"><template v-for="l in group" :key="l.id"><a href="#trail" :data-color="colorOf(l)" :aria-current="line?.id === l.id" @click="chosenId = l.id">{{ l.text }}</a>{{ ' ' }}</template></p>
            <p class="sign"><span v-for="part in review.signOff" :key="part">{{ part }}</span></p>
          </div>
        </article>

        <LineTrail class="trail" :line="line" />

        <div v-if="!review.sentAt && job" class="below"><JobCard :job="job" :seconds="seconds" /></div>
        <div v-else-if="!review.sentAt" class="below">
          <div v-if="review.problem && mode === 'read'" class="notice coral" role="alert"><IconTile icon="warning" color="coral" class="white" /><span class="grow">{{ review.problem }}</span></div>
          <div v-if="review.checks !== 'passed' && mode === 'read'" class="notice amber"><span>{{ review.checks === 'stale' ? 'You changed the wording, so the nine checks need another look.' : `It missed: ${review.failedChecks.join(', ')}. Edit it, or ask for a rewrite.` }}</span><button v-if="review.checks === 'stale' && allowed('edit')" type="button" class="btn" :disabled="busy" @click="check">Check again</button></div>
          <div v-if="review.noDatedReason && review.checks === 'passed' && mode === 'read'" class="notice amber"><IconTile icon="clock" color="amber" class="white" /><span class="grow"><b>No dated reason found</b><span>Research found no recent news about them, so the email doesn’t say why now. You can still send it.</span></span></div>
          <div v-if="review.weak && mode === 'read'" class="notice amber"><IconTile icon="warning" color="amber" class="white" /><span class="grow"><b>This may be a weak lead</b><span>{{ review.weak }} You can still send it.</span></span></div>
          <Transition name="pop"><form v-if="mode === 'rewrite'" class="notice pink ask" @submit.prevent="rewrite"><label class="label" for="note">What should the writer change?</label><textarea id="note" ref="noteField" v-model="note" class="field" rows="2" maxlength="500" /><div class="wrap-row"><button v-for="idea in ideas" :key="idea" type="button" class="btn light" @click="note = idea">{{ idea }}</button><button class="btn primary last" :disabled="busy || !note.trim()">Write a new draft</button></div></form></Transition>

          <JudgeChecks v-if="review.judged?.length && allowed('edit') && mode === 'read'" :key="review.draft ?? 0" :checks="review.judged" :busy="busy" @judge="judge" />

          <template v-if="allowed('send')">
            <div class="notice" :class="mailbox ? 'green' : 'blue'"><IconTile :icon="mailbox ? 'tick' : 'mail'" :color="mailbox ? 'green' : 'blue'" class="white" /><span class="grow"><b>{{ mailbox ? 'Sending from your mailbox' : 'Connect your mailbox to send' }}</b><span>{{ mailbox ? `${mailbox.email} is connected.` : `Emails go out from ${me?.member.email}. We can send, not read.` }}</span></span><template v-if="!mailbox"><button v-for="provider in mailProviders" :key="provider" type="button" class="btn primary" @click="connect(provider)">Connect{{ mailProviders.length > 1 ? ` ${providerLabels[provider].name}` : '' }}</button></template></div>
            <fieldset v-if="review.confirmations.length"><legend>Only you can confirm {{ review.confirmations.length === 1 ? 'this' : 'these' }}</legend><ConfirmCard v-for="item in review.confirmations" :key="item.id" :title="item.title" :detail="item.detail" :model-value="confirmed.includes(item.id)" @update:model-value="tick(item.id, $event)" /><NuxtLink v-if="!review.sentAt && allowed('research')" :to="`/leads/${id}?edit=1`" class="correct"><AppIcon name="write" :size="16" />Something’s wrong? Correct their details</NuxtLink></fieldset>
          </template>

          <div class="actions">
            <div v-if="left" class="row" role="status"><RingMeter :value="left" :max="5" :size="60"><span class="count">{{ left }}</span></RingMeter><span>Sending to {{ review.to.name }}</span><button type="button" class="btn" @click="undo">Undo</button></div>
            <template v-else>
              <button v-if="allowed('send')" type="button" class="btn primary send" :disabled="!!blocker || busy || leaving" @click="send"><AppIcon name="plane" />{{ leaving ? 'Sending' : 'Send email' }}</button>
              <template v-if="allowed('edit') && mode !== 'edit'"><button ref="editButton" type="button" class="btn" @click="edit">Edit</button><button type="button" class="btn" :aria-expanded="mode === 'rewrite'" @click="mode = mode === 'rewrite' ? 'read' : 'rewrite'">Ask for a rewrite</button></template>
              <span class="small muted" role="status">{{ allowed('send') ? blocker : 'Your role can’t send emails. Ask a reviewer to take a look.' }}</span>
            </template>
          </div>
        </div>
      </div>
      <SampleNote v-if="review.sample" />
    </template>
  </main>
</template>

<style scoped>
.back { margin: 10px 0 2px -14px; }
.missing { display: grid; gap: 14px; margin-top: 12px; }
.cols { display: grid; grid-template: 'letter trail' auto 'below trail' 1fr / minmax(0, 1fr) 320px; gap: 0 24px; align-items: start; margin-top: 24px; }
.letter { grid-area: letter; padding: 32px; transition: transform .7s cubic-bezier(.6, -.2, .7, .4), opacity .7s; }
.leaving { transform: translate(40%, -60%) scale(.2) rotate(12deg); opacity: 0; }
.trail { grid-area: trail; }
.below { grid-area: below; min-width: 0; }
header { display: flex; flex-wrap: wrap; align-items: center; gap: 14px; margin-bottom: 22px; padding-bottom: 20px; border-bottom: 1px solid var(--line); }
header .grow { flex-basis: 220px; }
header b, header .small { display: block; overflow-wrap: anywhere; }
.body { font-size: 16px; line-height: 1.8; }
.body p { margin-bottom: 16px; }
.body a { margin: 0 -3px; padding: 2px 3px; border-radius: 6px; color: var(--ink); text-decoration: underline var(--c-fill) 1.5px; text-underline-offset: 5px; -webkit-box-decoration-break: clone; box-decoration-break: clone; transition: background .3s; }
.body a:hover { background: var(--ground); }
.body a[aria-current="true"] { background: var(--c-tint); text-decoration-color: transparent; }
.body .sign { margin: 0; }
.sign span { display: block; }
.working .body { background: linear-gradient(100deg, var(--ink-muted) 35%, #b9c4da 50%, var(--ink-muted) 65%) 0 0 / 300% 100%; -webkit-background-clip: text; background-clip: text; animation: sweep 2.4s linear infinite; }
.working .body :is(p, a) { color: transparent; text-decoration-color: transparent; }
.working .body a[aria-current] { background: none; }
.settled { animation: settle .8s var(--ease); }
@keyframes sweep { from { background-position: 100% 0; } to { background-position: 0 0; } }
@keyframes settle { from { opacity: 0; transform: translateY(12px); filter: blur(5px); } }
.editing { display: grid; gap: 12px; }
.editing .field { font-size: 16px; }
.line { display: flex; align-items: start; gap: 4px; transition: opacity .3s; }
.line .btn { width: 44px; flex: none; padding: 0; }
.removed .field { opacity: .5; text-decoration: line-through; }
textarea { line-height: 1.55; resize: vertical; field-sizing: content; }
.notice { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 14px; margin-top: 18px; padding: 16px 18px; border-radius: 18px; transition: background .5s; }
.notice .grow { flex-basis: 220px; }
.notice .grow > * { display: block; }
.notice.amber { background: var(--amber-tint); }
.notice.coral { background: var(--coral-tint); }
.notice.pink { background: var(--pink-tint); }
.notice.blue { background: #eef3ff; }
.notice.green { background: #effaf5; }
.ask { display: block; }
.ask .wrap-row { margin-top: 12px; }
.btn.light, .tile.white, .notice.amber .btn { background: #fff; }
.last { margin-left: auto; }
fieldset { display: grid; gap: 10px; margin-top: 26px; }
legend { font-size: 18px; font-weight: 600; letter-spacing: -.022em; }
.actions { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-top: 20px; }
.send { min-height: 54px; padding: 0 26px; font-size: 16px; }
.count { font-size: 20px; }
.sent { display: grid; justify-items: center; margin-top: 12px; padding: 72px 24px; text-align: center; }
.sent h1 { margin: 26px 0 6px; }
.sent .btn { margin-top: 24px; }
.plane { position: relative; animation: arrive 1.2s var(--ease) backwards; }
.tile.solid { position: relative; background: var(--primary); color: #fff; }
@keyframes arrive { from { transform: translate(-120px, 60px) scale(.5) rotate(-20deg); opacity: 0; } }
@media (max-width: 980px) { .cols { grid-template: 'letter' 'trail' 'below' / minmax(0, 1fr); gap: 20px; } .letter { padding: 24px 18px; } }
.correct { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; justify-self: start; }
</style>
