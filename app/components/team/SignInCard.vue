<script setup lang="ts">
import type { Provider, SignInSettings } from '#shared/contract'
import { PROVIDERS } from '#shared/contract'

const props = defineProps<{ settings: SignInSettings, domain: string, editable: boolean }>()
const emit = defineEmits<{ changed: [] }>()
const note = ref('')
const busy = ref(false)

async function save(change: Partial<SignInSettings>) {
  busy.value = true
  note.value = ''
  try {
    await $fetch('/api/sign-in', { method: 'PUT', body: { ...props.settings, ...change } })
    emit('changed')
  }
  catch (error) { note.value = errorText(error) }
  finally { busy.value = false }
}
const flip = (provider: Provider, on: boolean) => save({ providers: PROVIDERS.filter(p => p === provider ? on : props.settings.providers.includes(p)) })
</script>

<template>
  <section class="card">
    <h2>How people sign in</h2>
    <p class="muted">{{ editable ? 'Turn on what your company uses.' : 'Only the owner can change this.' }}</p>
    <SwitchRow v-for="provider in PROVIDERS" :key="provider" :title="providerLabels[provider].name" :note="providerLabels[provider].note" :icon="providerLabels[provider].icon" :color="providerLabels[provider].color" :disabled="!editable || busy" :model-value="settings.providers.includes(provider)" @update:model-value="flip(provider, $event)" />
    <SwitchRow :title="`Only ${domain} addresses`" note="Personal emails can’t get in" icon="shield" color="green" :disabled="!editable || busy" :model-value="settings.workDomainOnly" @update:model-value="save({ workDomainOnly: $event })" />
    <SwitchRow title="Invite only" note="Nobody joins without one" icon="mail" color="pink" :disabled="!editable || busy" :model-value="settings.inviteOnly" @update:model-value="save({ inviteOnly: $event })" />
    <p class="note small" role="status">{{ note }}</p>
  </section>
</template>

<style scoped>
h2 + p { margin: 4px 0 14px; }
.note { min-height: 20px; margin-top: 8px; color: var(--amber); }
</style>
