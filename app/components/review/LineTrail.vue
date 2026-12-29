<script setup lang="ts">
import type { Color, EmailLine, TrailItem } from '#shared/contract'
import type { IconName } from '~/utils/icons'

const props = defineProps<{ line: EmailLine | undefined }>()
const looks: Record<TrailItem['kind'], { name: string, icon: IconName, color: Color }> = {
  pain: { name: 'Pain', icon: 'pains', color: 'coral' }, signal: { name: 'Signal', icon: 'bell', color: 'amber' }, source: { name: 'Source', icon: 'link', color: 'blue' },
  service: { name: 'Service', icon: 'match', color: 'green' }, ask: { name: 'The ask', icon: 'tick', color: 'pink' }, yours: { name: 'Your words', icon: 'write', color: 'amber' },
}
const items = computed(() => props.line ? [{ name: 'This line', icon: 'mail' as IconName, color: 'pink' as Color, text: `“${props.line.text}”` }, ...props.line.trail.map(t => ({ ...looks[t.kind], text: t.text }))] : [])
</script>

<template>
  <aside id="trail" class="card">
    <h2>Where this line came from</h2>
    <p class="muted">Tap any underlined line to trace it back.</p>
    <ol :key="line?.id"><li v-for="(item, i) in items" :key="i" :style="{ animationDelay: `${i * 0.1}s` }"><span class="rail"><IconTile :icon="item.icon" :color="item.color" :size="44" /></span><span class="text"><b>{{ item.name }}</b><span>{{ item.text }}</span></span></li></ol>
    <p v-if="line && !line.trail.length" class="muted">No finding is linked to this line. Check it yourself before you send.</p>
  </aside>
</template>

<style scoped>
h2 + p { margin: 4px 0 20px; }
ol { margin: 0; padding: 0; list-style: none; }
li { display: grid; grid-template-columns: 44px minmax(0, 1fr); gap: 14px; animation: slide .45s var(--ease) backwards; }
.rail { display: flex; flex-direction: column; align-items: center; }
li:not(:last-child) .rail::after { content: ''; flex: 1; width: 2px; min-height: 16px; background: #dce4f2; }
.text { padding-bottom: 20px; color: var(--ink-soft); overflow-wrap: anywhere; }
.text b { display: block; color: var(--ink); }
@keyframes slide { from { opacity: 0; transform: translateX(14px); } }
</style>
