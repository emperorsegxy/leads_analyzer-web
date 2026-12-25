<script setup lang="ts">
import { STEPS } from '#shared/contract'

/** The seven steps orbit the email. They gather in as someone signs in. */
const props = defineProps<{ phase: 'idle' | 'opening' | 'done' }>()
const radius = computed(() => ({ idle: 158, opening: 118, done: 0 })[props.phase])
const place = (i: number) => {
  const angle = (360 / STEPS.length) * i
  return { transform: `rotate(${angle}deg) translateY(-${radius.value}px) rotate(-${angle}deg)`, opacity: props.phase === 'done' ? 0 : 1 }
}
</script>

<template>
  <div class="scene" aria-hidden="true">
    <div class="orbit">
      <i class="halo outer" /><i class="halo" />
      <div class="turn">
        <div v-for="(step, i) in STEPS" :key="step.id" class="seat" :style="place(i)">
          <span :data-color="step.color"><AppIcon :name="step.id" :size="26" /></span>
        </div>
      </div>
      <template v-if="phase === 'done'">
        <b v-for="n in 14" :key="n" class="spark" :data-color="STEPS[n % 7]!.color" :style="{ transform: `rotate(${n * (360 / 14)}deg) translateY(-52px)` }"><i /></b>
      </template>
      <div class="core" :class="phase"><AppIcon :name="phase === 'done' ? 'tick' : 'plane'" :size="48" /></div>
    </div>
    <div class="float top"><ScoreRing :score="83" /><span><b>Qualified</b><span class="muted small">Lumeva Homes</span></span></div>
    <div class="float bottom"><IconTile icon="mail" color="pink" /><span><b>Email ready</b><span class="muted small">Passed all nine checks</span></span></div>
  </div>
</template>

<style scoped>
.scene { position: relative; display: grid; place-items: center; min-height: 320px; overflow: hidden; background: #eef3ff; }
.orbit { position: relative; width: 380px; height: 380px; }
.turn { position: absolute; inset: 0; animation: spin 46s linear infinite; }
.seat { position: absolute; top: 50%; left: 50%; width: 62px; height: 62px; margin: -31px; transition: transform 1s cubic-bezier(.6, -.1, .2, 1), opacity .6s; }
.seat span { display: grid; place-items: center; width: 62px; height: 62px; border-radius: 21px; background: #fff; color: var(--c); box-shadow: 0 12px 28px rgb(37 58 120 / 14%); animation: spin 46s linear infinite reverse; }
.halo { position: absolute; top: 50%; left: 50%; width: 316px; height: 316px; border: 1.5px solid #d3dffa; border-radius: 50%; transform: translate(-50%, -50%); }
.outer { width: 500px; height: 500px; opacity: .5; }
.core { position: absolute; top: 50%; left: 50%; display: grid; place-items: center; width: 112px; height: 112px; margin: -56px; border-radius: 36px; background: var(--primary); color: #fff; box-shadow: 0 22px 50px rgb(37 99 235 / 34%); transition: background .6s, transform .6s var(--spring); animation: bob 5s ease-in-out infinite; }
.core.opening { transform: scale(.94); }
.core.done { background: var(--green); transform: scale(1.16); }
.spark { position: absolute; top: 50%; left: 50%; }
.spark i { position: absolute; top: -4px; left: -4px; width: 9px; height: 9px; border-radius: 50%; background: var(--c-fill); animation: burst 1.1s cubic-bezier(.12, .8, .3, 1) both; }
.float { position: absolute; display: flex; align-items: center; gap: 12px; padding: 12px 16px 12px 12px; border-radius: 18px; background: #fff; box-shadow: 0 16px 36px rgb(37 58 120 / 13%); animation: bob 6s ease-in-out infinite; }
.float b, .float .small { display: block; }
.top { top: 9%; left: 7%; animation-delay: -2s; }
.bottom { right: 7%; bottom: 9%; animation-delay: -4s; }
@keyframes spin { to { rotate: 360deg; } }
@keyframes bob { 50% { translate: 0 -9px; } }
@keyframes burst { from { transform: scale(.4); opacity: 1; } to { transform: translateY(-78px); opacity: 0; } }
@media (max-width: 860px) {
  .scene { order: -1; min-height: 0; height: 270px; }
  .orbit { scale: .66; margin: -60px; }
  .float { display: none; }
}
</style>
