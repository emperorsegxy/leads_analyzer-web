<script setup lang="ts">
import type { StepId } from '#shared/contract'

/** A small picture of what each step does, shown while it works. */
defineProps<{ step: StepId }>()
</script>

<template>
  <svg viewBox="0 0 220 160" aria-hidden="true">
    <g v-if="step === 'research'">
      <rect x="58" y="16" width="104" height="128" rx="16" class="paper" /><path d="M76 46h66M76 66h48M76 86h66M76 106h38" class="thick" stroke="#c5d7ff" />
      <g class="scan"><circle cx="134" cy="54" r="20" fill="#fff" fill-opacity=".7" stroke="#2563eb" stroke-width="5" /><path d="M149 69l13 13" stroke="#2563eb" stroke-width="6" /></g>
    </g>
    <g v-else-if="step === 'qualify'">
      <rect v-for="(bar, i) in [[90, '#2563eb'], [78, '#8b6cf6'], [96, '#35b58c'], [68, '#f6b73c'], [106, '#f077be']] as const" :key="i" class="rise" :x="30 + i * 34" :y="140 - bar[0]" width="24" :height="bar[0]" rx="9" :fill="bar[1]" :style="{ animationDelay: `${-0.4 * i}s` }" />
      <path d="M18 78h184" stroke="#101b3b" stroke-width="2.5" stroke-dasharray="2 7" />
    </g>
    <g v-else-if="step === 'pains'">
      <circle cx="110" cy="80" r="60" class="paper" /><path d="M14 84h50l12-34l20 70l20-88l16 52h74" stroke="#ffc9cb" stroke-width="6" /><path class="beat" pathLength="100" d="M14 84h50l12-34l20 70l20-88l16 52h74" stroke="#db4650" stroke-width="6" />
    </g>
    <g v-else-if="step === 'rank'">
      <rect class="down" x="30" y="24" width="104" height="30" rx="11" fill="#ffd98a" /><rect class="up" x="30" y="66" width="160" height="30" rx="11" fill="#f6b73c" /><rect x="30" y="108" width="72" height="30" rx="11" fill="#ffe9bb" />
    </g>
    <g v-else-if="step === 'match'">
      <circle class="from-left" cx="86" cy="80" r="44" fill="#ff9a9e" fill-opacity=".85" /><circle class="from-right" cx="134" cy="80" r="44" fill="#35b58c" fill-opacity=".8" />
    </g>
    <g v-else-if="step === 'write'">
      <rect x="40" y="16" width="140" height="128" rx="16" class="paper" /><path d="M60 46h70M60 70h98" class="thick" stroke="#f3b6db" /><path class="ink thick" pathLength="100" d="M60 96h90" stroke="#c2358f" />
      <path class="pen" d="M150 94l6-15l22-22l9 9l-22 22z" fill="#ffd98a" stroke="#101b3b" stroke-width="3" />
    </g>
    <g v-else>
      <rect x="34" y="16" width="152" height="128" rx="16" class="paper" /><path d="M92 48h70M92 80h54M92 112h64" class="thick" stroke="#bfe3ee" />
      <g v-for="(color, i) in ['#35b58c', '#2563eb', '#8b6cf6']" :key="color" class="tick" :style="{ animationDelay: `${i * 0.35}s` }"><circle cx="64" :cy="48 + i * 32" r="13" :fill="color" /><path :d="`M58 ${48 + i * 32}l4 4l8-8`" stroke="#fff" stroke-width="3" /></g>
    </g>
  </svg>
</template>

<style scoped>
svg { width: 100%; max-width: 240px; fill: none; stroke-linecap: round; stroke-linejoin: round; }
svg * { transform-box: fill-box; }
.paper { fill: #fff; }
.thick { stroke-width: 7; }
.scan { animation: scan 3.4s ease-in-out infinite; }
.rise { transform-origin: bottom; animation: rise 1.6s var(--ease) infinite alternate; }
.beat { stroke-dasharray: 45 55; animation: beat 1.7s linear infinite; }
.down { animation: down 2.6s cubic-bezier(.6, 0, .3, 1) infinite; }
.up { animation: up 2.6s cubic-bezier(.6, 0, .3, 1) infinite; }
.from-left { animation: from-left 2.2s cubic-bezier(.6, 0, .3, 1) infinite alternate; }
.from-right { animation: from-right 2.2s cubic-bezier(.6, 0, .3, 1) infinite alternate; }
.ink { stroke-dasharray: 100; animation: ink 2.8s ease-in-out infinite; }
.pen { animation: pen 2.8s ease-in-out infinite; }
.tick { transform-origin: center; animation: tick 2.4s var(--spring) infinite; }
@keyframes scan { 30% { transform: translate(-46px, 18px); } 65% { transform: translate(2px, 46px); } }
@keyframes rise { from { transform: scaleY(.25); } }
@keyframes beat { from { stroke-dashoffset: 100; } to { stroke-dashoffset: 0; } }
@keyframes down { 0%, 20% { transform: none; } 50%, 75% { transform: translateY(42px); } }
@keyframes up { 0%, 20% { transform: none; } 50%, 75% { transform: translateY(-42px); } }
@keyframes from-left { from { transform: translateX(-22px); } }
@keyframes from-right { from { transform: translateX(22px); } }
@keyframes ink { 0% { stroke-dashoffset: 100; } 60%, 90% { stroke-dashoffset: 0; } }
@keyframes pen { 0% { transform: translateX(-86px); } 60%, 90% { transform: none; } }
@keyframes tick { 0% { transform: scale(0); } 25%, 85% { transform: scale(1); } }
</style>
