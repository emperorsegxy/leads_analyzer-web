<script setup lang="ts">
import type { RunSummary } from '#shared/contract'
import { STEPS } from '#shared/contract'

/** Newest first. `open` is the run on the screen. */
const props = defineProps<{ runs: RunSummary[], open: string }>()
defineEmits<{ open: [run: RunSummary] }>()

const contacts = computed(() => new Set(props.runs.map(r => r.contact)).size)
const colors = { queued: 'blue', running: 'blue', finished: 'green', stopped: 'amber', failed: 'coral' } as const
const said = (run: RunSummary) => ({ queued: 'Waiting for its turn', running: 'Running now', stopped: `Scored ${run.score}, under ${run.passMark}`, failed: 'Didn’t finish', finished: run.offer ?? 'Finished' })[run.state]
const from = (run: RunSummary) => run.start === 'research' ? 'From the start' : `From ${STEPS.find(s => s.id === run.start)!.name}`
</script>

<template>
  <section class="card">
    <h2>{{ plural(runs.length, 'run') }}</h2>
    <ol>
      <li v-for="run in runs" :key="run.id" :data-color="colors[run.state]">
        <button type="button" :aria-current="run.id === open ? 'true' : undefined" @click="$emit('open', run)">
          <span class="mark"><AppIcon :name="run.state === 'finished' ? 'tick' : run.state === 'failed' ? 'warning' : run.state === 'stopped' ? 'qualify' : 'pulse'" :size="16" /></span>
          <span class="grow"><b>{{ said(run) }}</b><span class="muted small">{{ shortTime(run.startedAt) }}. {{ contacts > 1 ? `For ${run.contact}` : from(run) }}</span></span>
          <span v-if="run.score !== null" class="score">{{ run.score }}</span>
        </button>
      </li>
    </ol>
  </section>
</template>

<style scoped>
h2 { margin-bottom: 10px; }
ol { margin: 0 -8px; padding: 0; list-style: none; }
li { position: relative; }
li + li::before { content: ''; position: absolute; top: -13px; left: 23px; width: 2px; height: 22px; border-radius: 2px; background: var(--line-strong); }
button { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 58px; padding: 8px; border: 0; border-radius: 14px; background: none; line-height: 1.35; text-align: left; cursor: pointer; transition: background .25s; }
button:hover { background: var(--ground); }
[aria-current] { background: var(--c-tint); }
.mark { position: relative; display: grid; place-items: center; flex: none; width: 32px; height: 32px; border-radius: 50%; background: var(--c-tint); color: var(--c); transition: background .3s, color .3s, transform .35s var(--spring); }
button:hover .mark { transform: scale(1.1); }
[aria-current] .mark { background: var(--c-fill); color: #fff; }
b, .small { display: block; }
.score { font-weight: 600; }
</style>
