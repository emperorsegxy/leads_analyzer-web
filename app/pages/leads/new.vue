<script setup lang="ts">
import type { Color, LeadDraft } from '#shared/contract'
import { leadInputSchema, STEPS } from '#shared/contract'
import { addressConcern } from '#shared/address'
import type { IconName } from '~/utils/icons'

const { ready, allowed } = useWorkspace()
await ready

type TextField = Exclude<keyof LeadDraft, 'passMark'>
interface Field { name: TextField, label: string, icon: IconName, color: Color, type?: string, placeholder?: string, wide?: boolean }
const main: Field[] = [
  { name: 'company', label: 'Company', icon: 'home', color: 'blue', placeholder: 'Lumeva Homes' },
  { name: 'website', label: 'Website', icon: 'globe', color: 'cyan', placeholder: 'lumevahomes.example' },
  { name: 'contactName', label: 'Contact name', icon: 'person', color: 'pink', placeholder: 'Adaeze Bello' },
  { name: 'contactTitle', label: 'Job title', icon: 'badge', color: 'violet', placeholder: 'Managing Director' },
  { name: 'contactEmail', label: 'Contact email', icon: 'mail', color: 'green', type: 'email', placeholder: 'adaeze@lumevahomes.example', wide: true },
]
const more: Field[] = [
  { name: 'industry', label: 'Industry', icon: 'bag', color: 'blue', placeholder: 'Real estate' },
  { name: 'location', label: 'Location', icon: 'pin', color: 'coral', placeholder: 'Lagos, Nigeria' },
  { name: 'employees', label: 'Employees', icon: 'people', color: 'violet', placeholder: '11 to 50' },
  { name: 'revenue', label: 'Yearly revenue', icon: 'coin', color: 'green', placeholder: 'Leave blank if unsure' },
  { name: 'notes', label: 'Anything else', icon: 'note', color: 'amber', placeholder: 'How you know them, or what to look for', wide: true },
]
const times = ['5 min', 'Seconds', '3 min', '1 min', '1 min', '2 min', '1 min']

const form = reactive<Record<TextField, string>>({ company: '', website: '', contactName: '', contactTitle: '', contactEmail: '', industry: '', location: '', employees: '', revenue: '', notes: '' })
const passMark = ref(60)
const tried = ref(false)
const busy = ref(false)
const failure = ref('')

const errors = computed(() => {
  const found: Partial<Record<TextField, string>> = {}
  if (!tried.value) return found
  for (const issue of leadInputSchema.safeParse({ ...form, passMark: passMark.value }).error?.issues ?? []) found[issue.path[0] as TextField] ??= issue.message
  return found
})

/** Worth knowing before paying for research, but not a reason to stop. */
const hints = computed(() => ({ contactEmail: addressConcern(form.contactEmail, form.website) }) as Partial<Record<TextField, string | null>>)

async function start() {
  tried.value = true
  failure.value = ''
  const result = leadInputSchema.safeParse({ ...form, passMark: passMark.value })
  if (!result.success) {
    failure.value = 'Fix the highlighted fields first.'
    await nextTick()
    document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
    return
  }
  busy.value = true
  try {
    const lead = await $fetch('/api/leads', { method: 'POST', body: { ...form, passMark: passMark.value } })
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
            <div class="fields"><IconField v-for="field in main" :key="field.name" v-model="form[field.name]" v-bind="field" :class="{ wide: field.wide }" :error="errors[field.name]" :hint="hints[field.name]" required /></div>
            <details>
              <summary><IconTile icon="next" :size="34" class="chevron" />Add what you already know</summary>
              <div class="fields"><IconField v-for="field in more" :key="field.name" v-model="form[field.name]" v-bind="field" :class="{ wide: field.wide }" :error="errors[field.name]" /></div>
            </details>
          </section>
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
          <PassMarkCard v-model="passMark" :busy="busy" action="Start research" />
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
.fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px; align-items: start; }
.wide { grid-column: 1 / -1; }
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
@media (max-width: 720px) { .fields { grid-template-columns: minmax(0, 1fr); } .plan { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
</style>
