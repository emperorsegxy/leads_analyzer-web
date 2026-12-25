<script setup lang="ts">
import type { StepResults } from '#shared/contract'

defineProps<{ result: StepResults['write'] }>()
</script>

<template>
  <div class="drafts">
    <article v-for="draft in result.drafts" :key="draft.number" :class="{ kept: draft.kept }">
      <div class="between"><b>Draft {{ draft.number }}</b><BaseChip :color="draft.kept ? 'green' : 'coral'">{{ draft.kept ? 'Kept' : 'Sent back' }}</BaseChip></div>
      <h3>{{ draft.subject }}</h3>
      <p class="opening">{{ draft.opening }}</p>
      <p class="note"><b>{{ draft.kept ? 'Why it stayed:' : 'Why it went back:' }}</b> {{ draft.note }}</p>
    </article>
  </div>
</template>

<style scoped>
.drafts { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 16px; }
article { display: flex; flex-direction: column; padding: 22px; border-radius: 20px; background: var(--ground); animation: in .6s var(--ease) backwards; }
article:nth-child(2) { animation-delay: .12s; }
article:nth-child(3) { animation-delay: .24s; }
.kept { background: var(--pink-tint); }
.between { display: flex; align-items: center; justify-content: space-between; }
h3 { margin: 16px 0 8px; font-size: 17px; }
.opening { margin-bottom: 18px; color: var(--ink-soft); }
.note { margin-top: auto; padding: 13px 15px; border-radius: 14px; background: #fff; }
@keyframes in { from { opacity: 0; transform: translateY(12px); } }
</style>
