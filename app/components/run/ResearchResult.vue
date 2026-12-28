<script setup lang="ts">
import type { Color, Fact, Signal, StepId, StepProgress, StepResults } from '#shared/contract'
import type { IconName } from '~/utils/icons'
import { comparedView } from '~/utils/compared'
import { readRecheck, recheckView } from '~/utils/recheck'

const props = defineProps<{ result: StepResults['research'], step?: StepProgress, /** Steps kept from the last run. */ kept?: StepId[] }>()
const looks: Record<Signal['kind'], { icon: IconName, color: Color }> = { news: { icon: 'spark', color: 'violet' }, launch: { icon: 'home', color: 'green' }, hire: { icon: 'person', color: 'amber' }, post: { icon: 'horn', color: 'blue' } }
const factIcons: Record<Fact['kind'], { icon: IconName, color: Color }> = { place: { icon: 'pin', color: 'coral' }, age: { icon: 'flag', color: 'violet' }, people: { icon: 'people', color: 'blue' }, money: { icon: 'coin', color: 'green' } }
const factStates: Record<Fact['state'], { name: string, color: Color | 'grey' }> = { sourced: { name: 'Sourced', color: 'green' }, unverified: { name: 'Unverified', color: 'amber' }, disputed: { name: 'Disputed', color: 'amber' }, missing: { name: 'No source', color: 'grey' } }

/** An article's date isn't when the thing in it happened, so it says so. */
const when = (signal: Signal) => signal.written ? `Written about ${longDate(signal.date)}` : longDate(signal.date)

const chosen = ref(props.result.signals.length - 1)
const current = computed(() => props.result.signals[chosen.value])

/** Places signals along the months they cover. Ones too close together stack upwards. */
const chart = computed(() => {
  const times = props.result.signals.map(s => Date.parse(s.date))
  if (!times.length) return { months: [], points: [] }
  const first = new Date(Math.min(...times)), last = new Date(Math.max(...times))
  const start = Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), 1)
  const end = Date.UTC(last.getUTCFullYear(), last.getUTCMonth() + 1, 1)
  const place = (t: number) => 5 + (t - start) / (end - start) * 90
  const months = []
  for (let d = new Date(start); d.getTime() < end; d.setUTCMonth(d.getUTCMonth() + 1)) months.push({ name: d.toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' }), left: place(d.getTime()) })
  const points: { left: number, level: number }[] = []
  for (const t of times) {
    const left = place(t)
    let level = 0
    while (points.some(p => p.level === level && Math.abs(p.left - left) < 11)) level++
    points.push({ left, level })
  }
  return { months, points }
})
const height = computed(() => 118 + Math.max(0, ...chart.value.points.map(p => p.level)) * 54)
const compared = computed(() => comparedView(props.result.compared, props.kept ?? []))
const recheck = computed(() => recheckView(readRecheck({ result: props.result, step: props.step })))
</script>

<template>
  <div class="stack">
    <div v-if="compared" class="recheck">
      <IconTile icon="retry" color="blue" />
      <span>
        <b>{{ compared.title }}</b>
        <span class="soft">{{ compared.note }}</span>
        <span v-for="group in compared.groups" :key="group.name" class="item"><span class="small muted">{{ group.name }}</span><span v-for="item in group.items" :key="item">{{ item }}</span></span>
      </span>
    </div>
    <div v-if="result.signals.length" class="timeline" :style="{ height: `${height}px` }">
      <i class="line" /><span v-for="month in chart.months" :key="month.left" class="month small muted" :style="{ left: `${month.left}%` }">{{ month.name }}</span>
      <button v-for="(signal, i) in result.signals" :key="i" type="button" class="bubble" :data-color="looks[signal.kind].color" :aria-label="`${when(signal)}: ${signal.text}`" :aria-pressed="chosen === i" :style="{ left: `${chart.points[i]!.left}%`, bottom: `${50 + chart.points[i]!.level * 54}px`, animationDelay: `${i * 0.12}s` }" @click="chosen = i"><AppIcon :name="looks[signal.kind].icon" /></button>
    </div>
    <div v-if="current" class="detail" role="status" :data-color="looks[current.kind].color"><b>{{ when(current) }}</b><span>{{ current.text }}</span><a v-if="current.url" class="small" :href="current.url" target="_blank" rel="noopener noreferrer">{{ current.source }}</a><span v-else class="small soft">{{ current.source }}</span></div>
    <p v-else class="muted">No dated signals turned up, so the email won’t claim any recent news.</p>
    <div v-if="recheck?.kept.length" class="recheck">
      <IconTile icon="clock" color="blue" />
      <span>
        <b>Checked again from an earlier run</b>
        <span class="soft">This news came from an earlier run and was checked again.</span>
        <span v-for="item in recheck.kept" :key="item.url ?? item.claim" class="item">
          <span>{{ item.claim }}</span>
          <span class="small muted">{{ item.note }}. {{ item.when }}.</span>
          <a v-if="item.url" class="small" :href="item.url" target="_blank" rel="noopener noreferrer">{{ item.url }}</a>
        </span>
      </span>
    </div>
    <div v-if="recheck?.gone.length" class="recheck gone">
      <IconTile icon="search" color="amber" />
      <span>
        <b>News from an earlier run that is gone</b>
        <span class="soft">Each item was opened again. It is no longer used.</span>
        <span v-for="item in recheck.gone" :key="item.url ?? item.claim" class="item">
          <span>{{ item.claim }}</span>
          <span class="small muted">{{ item.why }}</span>
          <span v-if="item.detail" class="small muted">{{ item.detail }}</span>
          <a v-if="item.url" class="small" :href="item.url" target="_blank" rel="noopener noreferrer">{{ item.url }}</a>
        </span>
      </span>
    </div>
    <div v-if="result.problems?.length" class="conflict"><IconTile icon="search" color="amber" /><span><b>Part of the research didn’t work</b><span v-for="problem in result.problems" :key="problem">{{ problem }}</span><span class="small muted">Run again from Research to try it once more.</span></span></div>
    <div v-for="conflict in result.conflicts" :key="conflict.title" class="conflict"><IconTile icon="warning" color="amber" /><span><b>{{ conflict.title }}</b><span>{{ conflict.detail }}</span></span></div>
    <details v-if="result.setAside?.length" class="aside">
      <summary><IconTile icon="search" color="blue" /><span class="grow"><b>{{ result.setAside.length === 1 ? '1 story' : `${result.setAside.length} stories` }} left out</b><span class="soft">Nothing on the page showed it was this company, so no agent used it.</span></span><AppIcon name="next" class="chevron" /></summary>
      <ul><li v-for="story in result.setAside" :key="story.text">{{ story.text }} <a v-if="story.url" class="small" :href="story.url" target="_blank" rel="noopener noreferrer">{{ story.source }}</a><span v-else class="small soft">{{ story.source }}</span></li></ul>
      <p class="small soft">Is it really them? Edit details, add that city to the location, and run again from research.</p>
    </details>
    <div class="facts"><div v-for="fact in result.facts" :key="fact.label" class="fact"><IconTile :icon="factIcons[fact.kind].icon" :color="factIcons[fact.kind].color" /><span class="grow"><span class="small muted">{{ fact.label }}</span><b>{{ fact.value }}</b><span v-if="fact.source && fact.state !== 'sourced'" class="small muted">{{ fact.source }}</span></span><BaseChip :color="factStates[fact.state].color">{{ factStates[fact.state].name }}</BaseChip></div></div>
  </div>
</template>

<style scoped>
.stack { display: grid; gap: 12px; }
.timeline { position: relative; border-radius: 20px; background: var(--ground); overflow: hidden; }
.line { position: absolute; right: 0; bottom: 40px; left: 0; height: 2px; background: #dce4f2; }
.month { position: absolute; bottom: 10px; }
.bubble { position: absolute; display: grid; place-items: center; width: 46px; height: 46px; margin-left: -23px; border: 0; border-radius: 50%; background: var(--c-tint); color: var(--c); box-shadow: 0 4px 12px rgb(37 58 120 / 12%); cursor: pointer; transition: transform .4s var(--spring), box-shadow .3s; animation: pop .6s var(--spring) backwards; }
.bubble:hover { transform: scale(1.12); }
.bubble[aria-pressed="true"] { transform: scale(1.12); box-shadow: 0 0 0 3px #fff, 0 0 0 5px var(--c-fill); }
.detail { display: grid; padding: 16px 18px; border-radius: 16px; background: var(--c-tint); transition: background .4s; }
.soft { color: var(--ink-soft); }
.conflict { display: flex; align-items: center; gap: 14px; padding: 16px 18px; border-radius: 16px; background: #fff8e8; }
.conflict b, .conflict b ~ span { display: block; }
.recheck { display: flex; align-items: flex-start; gap: 14px; padding: 16px 18px; border-radius: 16px; background: var(--blue-tint); }
.recheck.gone { background: #fff8e8; }
.recheck b, .recheck .soft, .recheck .item, .recheck .item > span { display: block; }
.recheck .item { margin-top: 10px; }
.recheck a { word-break: break-all; }
.aside { border: 1px solid #e6ebf5; border-radius: 16px; padding: 16px 18px; }
.aside summary { display: flex; align-items: center; gap: 14px; cursor: pointer; list-style: none; }
.aside summary::-webkit-details-marker { display: none; }
.aside summary b, .aside summary .soft { display: block; }
.aside ul { display: grid; gap: 10px; margin: 14px 0; padding-left: 18px; }
.chevron { flex: none; transition: transform .35s var(--spring); }
.aside[open] .chevron { transform: rotate(90deg); }
.facts { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.fact { display: flex; align-items: center; gap: 14px; padding: 16px; border: 1px solid #e6ebf5; border-radius: 18px; }
.fact b, .fact .grow > .small { display: block; }
@keyframes pop { from { transform: scale(.6); opacity: 0; } }
@media (max-width: 1080px) { .facts { grid-template-columns: minmax(0, 1fr); } }
</style>
