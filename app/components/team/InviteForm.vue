<script setup lang="ts">
import type { InviteInput } from '#shared/contract'
import { ASSIGNABLE_ROLES, inviteInputSchema } from '#shared/contract'

defineProps<{ domain: string }>()
const emit = defineEmits<{ sent: [] }>()
const draft = ref<InviteInput>({ email: '', role: 'reviewer' })
const busy = ref(false)
const failure = ref('')
const ready = computed(() => inviteInputSchema.safeParse(draft.value).success)
const options = ASSIGNABLE_ROLES.map(value => ({ value, name: roleLabels[value].name }))

async function send() {
  busy.value = true
  failure.value = ''
  try {
    await $fetch('/api/invites', { method: 'POST', body: draft.value })
    emit('sent')
  }
  catch (error) { failure.value = errorText(error) }
  finally { busy.value = false }
}
</script>

<template>
  <form class="card" @submit.prevent="send">
    <div class="two">
      <div><label class="label" for="invite-email">Their work email</label><input id="invite-email" v-model="draft.email" class="field" type="email" :placeholder="`name@${domain}`"></div>
      <div><span class="label">What they’ll do</span><ChoicePills v-model="draft.role" label="Role" :options="options" /></div>
    </div>
    <div class="row foot"><button class="btn primary" :disabled="!ready || busy"><AppIcon name="plane" :size="17" />Send invite</button><span class="muted" role="status">{{ failure || roleLabels[draft.role].can }}</span></div>
  </form>
</template>

<style scoped>
.card { margin-bottom: 24px; }
.two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px; align-items: end; }
.foot { flex-wrap: wrap; margin-top: 18px; }
@media (max-width: 720px) { .two { grid-template-columns: minmax(0, 1fr); } }
</style>
