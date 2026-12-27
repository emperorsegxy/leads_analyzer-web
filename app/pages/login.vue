<script setup lang="ts">
import type { Provider, SignInError } from '#shared/contract'
import { PROVIDERS } from '#shared/contract'

definePageMeta({ layout: 'plain' })

const route = useRoute()
const { public: { sampleMode } } = useRuntimeConfig()
const { data: options } = await useFetch('/api/sign-in-options')
const domain = computed(() => options.value?.workspace.domain ?? '')
const providers = computed(() => PROVIDERS.filter(p => options.value?.providers.includes(p)))

const opening = ref<Provider | null>(null)
const phase = ref<'idle' | 'opening' | 'done'>('idle')
const email = ref('')

const PERSONAL = ['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'icloud.com']
const errors: Record<SignInError, string> = {
  'not-invited': 'You don’t have an invite yet. Ask your workspace owner to add you.',
  'wrong-domain': 'That account isn’t from your company. Sign in with your work account.',
  'provider-off': 'Your company has turned that option off. Pick another.',
  'not-verified': 'That account’s email isn’t verified yet. Verify it, then try again.',
  'failed': 'Sign-in didn’t finish. Try again.',
  'not-locked': 'This site isn’t private yet. In Vercel, turn on protection for all deployments, then try again.',
}
const refused = computed(() => errors[route.query.error as SignInError])

const emailDomain = computed(() => email.value.trim().toLowerCase().split('@')[1] ?? '')
const emailFits = computed(() => /^\S+@\S+$/.test(email.value.trim()) && emailDomain.value === domain.value)
const hint = computed(() => {
  if (opening.value) return `Opening ${providerLabels[opening.value].name}…`
  if (!emailDomain.value.includes('.')) return refused.value ?? 'New here? Ask your workspace owner for an invite.'
  if (PERSONAL.includes(emailDomain.value)) return 'That’s a personal address. Use your work email.'
  if (emailFits.value) return `Found it. ${domain.value} signs in with ${providerLabels[providers.value[0]!].name}.`
  return `There’s no workspace for ${emailDomain.value}. Check the spelling, or ask for an invite.`
})

async function signIn(provider: Provider) {
  if (opening.value) return
  opening.value = provider
  phase.value = 'opening'
  if (!sampleMode) return navigateTo(`/auth/${provider}`, { external: true })
  // Sample accounts have no provider page to visit, so show the whole animation.
  await new Promise(resolve => setTimeout(resolve, 1100))
  phase.value = 'done'
  await new Promise(resolve => setTimeout(resolve, 900))
  await navigateTo(`/auth/sample?provider=${provider}`, { external: true })
}
// Coming back with the browser's Back button restores the page mid-animation.
onMounted(() => window.addEventListener('pageshow', (event) => {
  if (event.persisted) { opening.value = null; phase.value = 'idle' }
}))
</script>

<template>
  <main class="login">
    <section>
      <AppLogo />
      <h1>Sign in to {{ options?.workspace.name }}</h1>
      <p class="muted">Use the work account you already have. No new password.</p>
      <div class="providers">
        <button v-for="provider in providers" :key="provider" type="button" class="provider" :disabled="!!opening" :class="{ faded: opening && opening !== provider }" @click="signIn(provider)">
          <IconTile :icon="providerLabels[provider].icon" :color="providerLabels[provider].color" />
          <span class="grow"><b>{{ providerLabels[provider].name }}</b><span class="muted small">{{ providerLabels[provider].note }}</span></span>
          <i v-if="opening === provider" class="spinner" aria-hidden="true" />
        </button>
      </div>
      <hr>
      <form @submit.prevent="emailFits && providers[0] && signIn(providers[0])">
        <label class="label" for="email">Not sure which one? Enter your work email</label>
        <div class="row">
          <input id="email" v-model="email" class="field" type="email" autocomplete="email" :placeholder="`you@${domain}`">
          <button class="btn primary" :disabled="!emailFits || !!opening">Continue</button>
        </div>
      </form>
      <p class="hint small" role="status" :class="{ good: emailFits, warn: !opening && !emailFits && (refused || emailDomain.includes('.')) }">{{ hint }}</p>
    </section>
    <SignInScene :phase="phase" />
  </main>
</template>

<style scoped>
.login { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.08fr); min-height: min(720px, calc(100dvh - 64px)); border-radius: 28px; overflow: hidden; background: #fff; box-shadow: 0 1px 2px rgb(16 27 59 / 4%), 0 24px 60px rgb(37 58 120 / 9%); }
section { display: flex; flex-direction: column; justify-content: center; padding: 44px 52px; min-width: 0; }
h1 { margin: 34px 0 6px; }
.providers { display: grid; gap: 10px; margin-top: 26px; }
.provider { display: flex; align-items: center; gap: 14px; min-height: 64px; padding: 8px 18px 8px 10px; border: 1px solid #e1e8f4; border-radius: 17px; background: #fff; text-align: left; cursor: pointer; transition: transform .4s var(--ease), box-shadow .4s, border-color .3s, opacity .4s; }
.provider:hover:enabled { transform: translateY(-2px); border-color: #c9d8fb; box-shadow: 0 14px 30px rgb(37 58 120 / 10%); }
.provider:hover:enabled :deep(.tile) { transform: rotate(-6deg) scale(1.08); }
.provider b, .provider .small { display: block; }
.faded { opacity: .35; }
.spinner { width: 20px; height: 20px; border: 2.5px solid var(--line-strong); border-top-color: var(--primary); border-radius: 50%; animation: spin .8s linear infinite; }
hr { width: 100%; margin: 24px 0 20px; border: 0; border-top: 1px solid var(--line); }
.hint { min-height: 42px; margin-top: 10px; color: var(--ink-muted); }
.good { color: var(--green); }
.warn { color: var(--amber); }
@keyframes spin { to { rotate: 360deg; } }
@media (max-width: 860px) {
  .login { grid-template-columns: minmax(0, 1fr); min-height: 0; }
  section { padding: 28px 20px 32px; }
}
</style>
