<script setup lang="ts">
import type { StepResults } from '#shared/contract'

const props = defineProps<{ result: StepResults['rank'], pains: StepResults['pains'] }>()
const chosen = ref(props.result.leadPainId)
const bubbles = computed(() => props.result.items.map((item, i) => {
  const index = props.pains.items.findIndex(p => p.id === item.painId)
  return { ...item, rank: i + 1, name: props.pains.items[index]?.name ?? 'Unnamed pain', look: painLook(index), lead: item.painId === props.result.leadPainId }
}))
const current = computed(() => bubbles.value.find(b => b.painId === chosen.value) ?? bubbles.value[0])
/** Zooms the impact axis to the range in use, so close scores stay apart. */
const left = computed(() => {
  const impacts = props.result.items.map(i => i.impact)
  const low = Math.min(...impacts) - 0.6, high = Math.max(...impacts) + 0.6
  return (impact: number) => (impact - low) / (high - low) * 100
})
/** Close scores would sit on top of each other, most of all on a phone. */
const plot = useTemplateRef<HTMLElement>('plot')
const room = ref({ width: 600, height: 252 })
let watching: ResizeObserver | undefined
onMounted(() => {
  watching = new ResizeObserver(([entry]) => (room.value = { width: entry!.contentRect.width, height: entry!.contentRect.height }))
  watching.observe(plot.value!)
})
onBeforeUnmount(() => watching?.disconnect())
const places = computed(() => {
  const { width, height } = room.value
  return spread(bubbles.value.map(b => ({ x: left.value(b.impact) / 100 * width, y: b.fit / 10 * height, size: b.lead ? 60 : 44 })), width, height).map(s => ({ left: `${s.x / width * 100}%`, bottom: `${s.y / height * 100}%` }))
})
</script>

<template>
  <div>
    <div class="map">
      <i class="sweet" /><span class="corner small lead">Best to lead with</span><span class="corner small fits">We can help more</span><span class="corner small hurts">Hurts more</span>
      <div ref="plot" class="plot"><button v-for="(bubble, i) in bubbles" :key="bubble.painId" type="button" class="bubble" :class="{ big: bubble.lead }" :data-color="bubble.look.color" :aria-label="`${bubble.rank}. ${bubble.name}`" :aria-pressed="current?.painId === bubble.painId" :style="{ ...places[i], animationDelay: `${i * 0.08}s` }" @click="chosen = bubble.painId">{{ bubble.rank }}</button></div>
    </div>
    <div v-if="current" class="pick" role="status">
      <IconTile :icon="current.look.icon" :color="current.look.color" />
      <div class="grow"><b>{{ current.name }}</b><p class="muted">{{ current.services.length ? `Matches ${current.services.join(', ')}.` : 'Nothing in the catalogue fits, so the email leaves it out.' }}</p><div class="bars small"><span>Hurts {{ current.impact }}<MeterBar :value="current.impact" color="coral" /></span><span>We can help {{ current.fit }}<MeterBar :value="current.fit" color="green" /></span><span v-if="current.urgency">Urgency {{ current.urgency }}<MeterBar :value="current.urgency" color="amber" /></span></div></div>
    </div>
    <div v-if="result.note" class="why"><AppIcon name="rank" :size="19" /><p><b>Why this one leads.</b> {{ result.note }}</p></div>
  </div>
</template>

<style scoped>
.map { position: relative; height: 330px; border-radius: 20px; background: var(--ground); }
.sweet { position: absolute; top: 0; right: 0; width: 50%; height: 50%; border-radius: 20px; background: var(--amber-tint); opacity: .75; }
.corner { position: absolute; color: var(--ink-muted); }
.lead { top: 12px; right: 16px; color: var(--amber); font-weight: 500; }
.fits { top: 12px; left: 16px; }
.hurts { right: 16px; bottom: 10px; }
.plot { position: absolute; inset: 44px 34px 34px; }
.bubble { position: absolute; width: 44px; height: 44px; margin: 0 0 -22px -22px; padding: 0; border: 0; border-radius: 50%; background: var(--c-fill); color: var(--ink); font-weight: 600; box-shadow: 0 6px 16px rgb(37 58 120 / 16%); cursor: pointer; transition: transform .4s var(--spring), box-shadow .3s; animation: pop .6s var(--spring) backwards; }
.bubble[data-color="blue"] { color: #fff; }
.big { width: 54px; height: 54px; margin: 0 0 -27px -27px; font-size: 17px; }
.bubble:hover { transform: scale(1.12); }
.bubble[aria-pressed="true"] { z-index: 1; transform: scale(1.12); box-shadow: 0 0 0 3px #fff, 0 0 0 5px var(--ink); }
.pick { display: flex; align-items: center; gap: 16px; margin-top: 14px; padding: 18px; border: 1px solid #e6ebf5; border-radius: 18px; }
.pick p { margin: 3px 0 10px; }
.bars { display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); gap: 12px 20px; }
.bars :deep(.meter) { margin-top: 5px; }
.why { display: flex; gap: 14px; margin-top: 14px; padding: 16px 18px; border-radius: 18px; background: var(--amber-tint); }
.why svg { flex: none; margin-top: 2px; color: var(--amber); }
@keyframes pop { from { transform: scale(.4); opacity: 0; } }
</style>
