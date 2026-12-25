<script setup lang="ts">
import type { Mailbox, MailboxProvider } from '#shared/contract'

const props = defineProps<{ mailbox: Mailbox | null, email: string }>()
const emit = defineEmits<{ changed: [] }>()
const { session } = useUserSession()
const { show } = useToast()
const connecting = ref(false)
// People who sign in with Okta pick the mailbox their company uses.
const choices = computed<MailboxProvider[]>(() => session.value?.provider === 'google' ? ['google'] : session.value?.provider === 'microsoft' ? ['microsoft'] : ['google', 'microsoft'])

function connect(provider: MailboxProvider, replies = false) {
  connecting.value = true
  return navigateTo({ path: `/connect/${provider}`, query: { replies: replies ? '1' : '0' } }, { external: true })
}
async function disconnect() {
  try {
    await $fetch('/api/mailbox', { method: 'DELETE' })
    emit('changed')
  }
  catch (error) { show(errorText(error)) }
}
</script>

<template>
  <section class="card">
    <div class="row head">
      <IconTile :icon="mailbox ? 'tick' : 'mail'" :color="mailbox ? 'green' : 'blue'" />
      <div class="grow"><h2>Your mailbox</h2><span class="muted">{{ mailbox ? `Emails go out from ${mailbox.email}.` : `Connect it so emails go out from ${email}. We can send, not read.` }}</span></div>
      <button v-if="mailbox" type="button" class="btn" @click="disconnect">Disconnect</button>
      <template v-else><button v-for="provider in choices" :key="provider" type="button" class="btn primary" :disabled="connecting" @click="connect(provider)">{{ choices.length > 1 ? `Connect ${providerLabels[provider].name}` : connecting ? 'Connecting' : 'Connect' }}</button></template>
    </div>
    <SwitchRow v-if="mailbox" class="replies" title="Track replies too" note="Asks for permission to read your mail, so replies can be matched to leads." :model-value="mailbox.tracksReplies" @update:model-value="connect(mailbox.provider, $event)" />
  </section>
</template>

<style scoped>
.head { flex-wrap: wrap; }
.grow { flex-basis: 180px; overflow-wrap: anywhere; }
.replies { margin-top: 16px; }
</style>
