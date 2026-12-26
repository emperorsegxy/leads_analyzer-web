<script setup lang="ts">
import type { LeadDetails, RerunInput, Run } from '#shared/contract'

/** `typed` is what someone entered on the new lead form for this person. */
const props = defineProps<{ run: Run, busy?: boolean, typed?: LeadDetails | null }>()
const emit = defineEmits<{ address: [email: string], start: [input: RerunInput], close: [] }>()

const typed = Object.fromEntries(Object.entries(props.typed ?? {}).filter(([, value]) => value))
const { form, result, errors, hints, check } = useDetailsForm({ ...props.run.details, ...typed })
const mark = ref(props.run.passMark)
const open = [...moreFields].some(f => props.run.details[f.name] || typed[f.name])

const changed = computed(() => {
  const now = result.value.success ? result.value.data : form
  return [...mainFields, ...moreFields].filter(f => now[f.name] !== props.run.details[f.name])
})
/** The agents never use the address, so a new one is free. */
const onlyAddress = computed(() => changed.value.length === 1 && changed.value[0]!.name === 'contactEmail')
const about = computed(() => {
  const names = changed.value.filter(f => f.name !== 'contactEmail').map(f => f.label.toLowerCase())
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]
})

async function save() {
  const details = await check()
  if (!details) return
  if (onlyAddress.value) emit('address', details.contactEmail)
  else emit('start', { passMark: mark.value, start: 'research', details })
}
</script>

<template>
  <form class="card edit" novalidate @submit.prevent="save">
    <div class="left">
      <h2>What should we correct?</h2>
      <DetailFields v-model="form" :fields="mainFields" :errors="errors" :hints="hints" required />
      <details :open="open"><summary><IconTile icon="next" :size="34" class="chevron" />What you already know</summary><DetailFields v-model="form" :fields="moreFields" :errors="errors" /></details>
    </div>
    <div class="right">
      <Transition name="swap" mode="out-in">
        <div v-if="!changed.length" key="none" class="free"><IconTile icon="write" color="blue" :size="72" /><h2>Nothing changed yet</h2><p class="muted">Correct a field and we’ll say whether the agents need to run again.</p><button type="button" class="btn" @click="$emit('close')">Close</button></div>
        <div v-else-if="onlyAddress" key="address" class="free"><IconTile icon="mail" color="green" :size="72" /><h2>No new run needed</h2><p class="muted">The research and the email stay as they are. Only the address changes.</p><button class="btn primary" :disabled="busy"><AppIcon name="tick" :size="19" />{{ busy ? 'Saving' : 'Save the address' }}</button></div>
        <div v-else key="run"><p class="why small"><AppIcon name="research" :size="17" /><span>A new {{ about }} needs new research. The run you have now stays in the history.</span></p><PassMarkCard v-model="mark" :busy="busy" action="Save and run again" /></div>
      </Transition>
    </div>
  </form>
</template>

<style scoped>
.edit { display: grid; grid-template-columns: minmax(0, 1fr) 320px; gap: 40px; align-items: center; margin-top: 20px; padding: 30px; }
.left { display: grid; gap: 20px; align-self: start; min-width: 0; }
.left h2 { font-size: 20px; }
details { border-top: 1px solid var(--line); }
summary { display: flex; align-items: center; gap: 12px; min-height: 44px; padding-top: 10px; font-weight: 500; cursor: pointer; list-style: none; }
summary::-webkit-details-marker { display: none; }
details[open] .chevron { transform: rotate(90deg); }
details .fields { padding-top: 14px; }
.free { display: grid; justify-items: center; gap: 6px; text-align: center; }
.free h2 { margin-top: 12px; }
.free .btn { margin-top: 14px; }
.why { display: flex; gap: 10px; margin-bottom: 18px; padding: 12px 14px; border-radius: 14px; background: var(--blue-tint); color: var(--ink-soft); }
.why svg { flex: none; margin-top: 1px; color: var(--blue); }
.swap-enter-active { transition: opacity .3s, transform .45s var(--ease); }
.swap-leave-active { transition: opacity .12s; }
.swap-enter-from { opacity: 0; transform: translateY(10px); }
.swap-leave-to { opacity: 0; }
@media (max-width: 980px) { .edit { grid-template-columns: minmax(0, 1fr); gap: 28px; } }
@media (max-width: 720px) { .edit { padding: 22px 16px; } }
</style>
