<script setup lang="ts">
import type { Lead } from '#shared/contract'
import { samePerson, STEPS } from '#shared/contract'

const { ready, allowed } = useWorkspace()
await ready

const times = ['5 min', 'Seconds', '3 min', '1 min', '1 min', '2 min', '1 min']
const { form, errors, hints, check } = useDetailsForm(emptyDetails())
const passMark = ref(60)
const busy = ref(false)
const failure = ref('')

/** Who we already have at this company, looked up once the website stops changing. */
const known = ref<Lead[]>([])
const same = computed(() => known.value.find(l => samePerson(l.contact, form.contactName)))
let wait: ReturnType<typeof setTimeout> | undefined
watch(() => form.website, (website) => {
  clearTimeout(wait)
  wait = setTimeout(async () => {
    const found = await $fetch('/api/leads/same-company', { query: { website } }).catch(() => [])
    if (website === form.website) known.value = found
  }, 350)
})
onBeforeUnmount(() => clearTimeout(wait))

const typed = useTypedDetails()
function update(lead: Lead) {
  typed.value = { ...form }
  return navigateTo(`/leads/${lead.id}?edit=1`)
}

async function start() {
  failure.value = ''
  const details = await check()
  if (!details) return (failure.value = 'Fix the highlighted fields first.')
  busy.value = true
  try {
    const lead = await $fetch('/api/leads', { method: 'POST', body: { ...details, passMark: passMark.value } })
    await navigateTo(`/leads/${lead.id}`)
  }
  catch (error) { failure.value = errorText(error) }
  finally { busy.value = false }
}
</script>

<template>
  <main>
    <div v-if="!allowed('research')" class="card blocked"><h1>You can’t start research</h1><p class="muted">Your role lets you look at leads. Ask an admin if you need to add them.</p></div>
    <form v-else novalidate @submit.prevent="start">
      <h1>Who should we look into?</h1>
      <p class="muted intro">A website and a contact are enough. Anything else gives the agents something to check against.</p>
      <div class="cols">
        <div class="left">
          <section class="card">
            <DetailFields v-model="form" :fields="mainFields" :errors="errors" :hints="hints" required />
            <details>
              <summary><IconTile icon="next" :size="34" class="chevron" />Add what you already know</summary>
              <DetailFields v-model="form" :fields="moreFields" :errors="errors" />
            </details>
          </section>
          <Transition name="pop"><KnownCompany v-if="known.length" :leads="known" :same="same" :contact="form.contactName.trim()" @update="update" /></Transition>
          <section class="card">
            <h2>What happens next</h2>
            <ol class="plan"><li v-for="(step, i) in STEPS" :key="step.id"><IconTile :icon="step.id" :color="step.color" /><b>{{ step.name }}</b><span class="muted small">{{ times[i] }}</span></li></ol>
          </section>
        </div>
        <aside class="card">
          <div class="preview">
            <UserAvatar :name="form.company || '?'" color="blue" :size="46" class="square" />
            <span class="grow"><b>{{ form.company || 'New lead' }}</b><span class="muted small">{{ [form.contactName, form.contactTitle].filter(Boolean).join(', ') || 'Add a contact' }}</span></span>
          </div>
          <PassMarkCard v-model="passMark" :busy="busy" :blocked="!!same" :action="same ? 'You already have them' : 'Start research'" />
          <p v-if="failure" class="failure small" role="alert">{{ failure }}</p>
        </aside>
      </div>
    </form>
  </main>
</template>

<style scoped>
h1 { margin-top: 18px; }
.intro { max-width: 62ch; margin-top: 6px; }
.blocked { margin-top: 24px; }
.cols { display: grid; grid-template-columns: minmax(0, 1fr) 320px; gap: 24px; align-items: start; margin-top: 24px; }
.left { display: grid; gap: 20px; min-width: 0; }
details { margin-top: 20px; border-top: 1px solid var(--line); }
summary { display: flex; align-items: center; gap: 12px; min-height: 44px; padding-top: 10px; font-weight: 500; cursor: pointer; list-style: none; }
summary::-webkit-details-marker { display: none; }
details[open] .chevron { transform: rotate(90deg); }
details .fields { padding-top: 14px; }
.plan { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 16px 8px; margin: 20px 0 0; padding: 0; list-style: none; }
.plan li { display: grid; justify-items: center; text-align: center; }
.plan b { margin-top: 8px; }
.preview { display: flex; align-items: center; gap: 12px; margin-bottom: 20px; padding-bottom: 18px; border-bottom: 1px solid var(--line); }
.preview b, .preview .small { display: block; overflow-wrap: anywhere; }
.avatar.square { border-radius: 15px; }
.failure { margin-top: 12px; color: #b0202d; text-align: center; }
@media (max-width: 900px) { .cols { grid-template-columns: minmax(0, 1fr); } }
@media (max-width: 720px) { .plan { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
</style>
