<script setup lang="ts">
import type { Color, Pain, ServiceMatch, StepResults } from '#shared/contract'

/** `canChoose` lets someone lead with one of the other services instead. */
const props = defineProps<{ result: StepResults['match'], pains?: Pain[], canChoose?: boolean, busy?: boolean }>()
const emit = defineEmits<{ choose: [name: string] }>()

const colors: Color[] = ['green', 'violet', 'amber', 'blue']
const all = computed(() => [props.result.best, ...props.result.others])
const painName = (id?: string | null) => props.pains?.find(p => p.id === id)?.name
const treats = (service: ServiceMatch) => service.painId !== props.result.painId && painName(service.painId)
/** The service someone is about to lead with. */
const picked = ref<string | null>(null)
/** Each button replaces the other, so the keyboard's place moves with them. */
const cancelled = ref<string | null>(null)
const vFocus = { mounted: (el: HTMLElement, { value }: { value?: boolean }) => { if (value !== false) el.focus({ preventScroll: true }) } }
function cancel(name: string) {
  cancelled.value = name
  picked.value = null
}
</script>

<template>
  <div>
    <div class="pair">
      <div class="side pain"><IconTile icon="pains" color="coral" class="white" /><b>Their pain</b><p>{{ painName(result.painId) }}</p></div>
      <span class="joint" aria-hidden="true"><AppIcon name="link" :size="21" /></span>
      <div class="side fix"><IconTile icon="match" color="green" class="white" /><b>{{ result.best.name }}</b><p>{{ result.best.why }}</p></div>
    </div>
    <div v-if="result.note" class="why"><IconTile icon="rank" color="amber" class="white" /><div><b>Why this one</b><p>{{ result.note }}</p></div></div>
    <p v-if="result.fixes" class="scores small muted">Two different questions: our best service scored {{ result.fixes }} of 10 for fixing this pain. The scores below say how well each one suits the company.</p>
    <div class="options">
      <article v-for="(service, i) in all" :key="service.name" :class="{ picked: picked === service.name }">
        <div class="row"><RingMeter :value="service.fit" :max="10" :color="colors[i % colors.length]" :size="54" :width="4.4" /><span class="grow"><b>{{ service.name }}</b><span class="small muted">Suits the company {{ service.fit }}, impact {{ service.impact }}</span></span></div>
        <p v-if="!i"><BaseChip color="green">Leads the email</BaseChip></p>
        <template v-else>
          <p class="small muted">{{ service.why }}</p>
          <p v-if="treats(service)" class="small treats"><AppIcon name="pains" :size="15" /><span>Treats: {{ treats(service) }}</span></p>
          <Transition v-if="canChoose" name="swap" mode="out-in">
            <div v-if="picked === service.name" class="ask" role="group" :aria-label="`Lead with ${service.name}`">
              <p class="small">Writes a new email around this service, using the research you have. Your current email is kept as an earlier draft.</p>
              <div class="wrap-row"><button v-focus type="button" class="btn primary" :disabled="busy" @click="emit('choose', service.name)">Write the email</button><button type="button" class="btn quiet" :disabled="busy" @click="cancel(service.name)">Cancel</button></div>
            </div>
            <button v-else v-focus="cancelled === service.name" type="button" class="btn" :aria-label="`Lead with this: ${service.name}`" @click="picked = service.name">Lead with this</button>
          </Transition>
        </template>
      </article>
    </div>
    <template v-if="result.avoided.length"><h3>Kept out of the email</h3><div class="wrap-row"><BaseChip v-for="name in result.avoided" :key="name">{{ name }}</BaseChip></div><p class="muted">{{ result.avoidedWhy }}</p></template>
  </div>
</template>

<style scoped>
.pair { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); }
.side { padding: 22px; border-radius: 20px; }
.side p { margin-top: 4px; color: var(--ink-soft); }
.side b { display: block; margin-top: 14px; }
.pain { background: var(--coral-tint); animation: from-left .7s var(--ease) backwards; }
.fix { background: var(--green-tint); animation: from-right .7s var(--ease) backwards; }
.tile.white { background: #fff; }
.joint { z-index: 1; display: grid; place-items: center; align-self: center; width: 46px; height: 46px; margin: 0 -14px; border: 4px solid #fff; border-radius: 50%; background: var(--ink); color: #fff; animation: snap .9s .25s var(--spring) backwards; }
.why { display: flex; gap: 16px; margin-top: 14px; padding: 18px 22px; border-radius: 20px; background: var(--amber-tint); animation: rise .6s .3s var(--ease) backwards; }
.why .tile { flex: none; }
.why p { margin-top: 3px; color: var(--ink-soft); }
.scores { margin-top: 14px; }
.options { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 14px; margin-top: 14px; }
article { display: flex; flex-direction: column; padding: 18px; border: 1px solid #e6ebf5; border-radius: 18px; transition: border-color .3s, box-shadow .4s; }
article.picked { border-color: var(--primary); box-shadow: 0 10px 28px rgb(37 99 235 / 12%); }
article b, article .grow .small { display: block; }
article p { margin-top: 12px; }
.treats { display: flex; gap: 8px; color: var(--ink-soft); }
.treats svg { flex: none; margin-top: 3px; color: var(--coral); }
article > .btn, .ask { margin-top: auto; }
article > .btn { align-self: flex-start; transform-origin: left; }
article p + .btn { margin-top: 16px; }
.ask .wrap-row { margin-top: 12px; }
h3 { margin: 24px 0 10px; font-size: 16px; }
h3 ~ p { margin-top: 10px; }
.swap-enter-active { transition: opacity .3s, transform .45s var(--ease); }
.swap-leave-active { transition: opacity .12s; }
.swap-enter-from { opacity: 0; transform: translateY(8px); }
.swap-leave-to { opacity: 0; }
@keyframes from-left { from { opacity: 0; transform: translateX(-14px); } }
@keyframes from-right { from { opacity: 0; transform: translateX(14px); } }
@keyframes snap { from { transform: scale(0) rotate(-90deg); } }
@keyframes rise { from { opacity: 0; transform: translateY(10px); } }
@media (max-width: 720px) { .pair { grid-template-columns: minmax(0, 1fr); } .joint { justify-self: center; margin: -10px 0; } }
</style>
