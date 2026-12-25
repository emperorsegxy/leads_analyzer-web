<script setup lang="ts">
import type { AgentProgress } from '#shared/contract'
import type { IconName } from '~/utils/icons'

defineProps<{ agents: AgentProgress[], icon: IconName }>()
const lines = { done: 'Done', waiting: 'Waiting' }
</script>

<template>
  <ul class="agents">
    <li v-for="agent in agents" :key="agent.role">
      <span class="agent" :class="agent.state"><AppIcon :name="agent.state === 'done' ? 'tick' : icon" :size="19" /></span>
      <span class="grow"><b>{{ agent.role }}</b><span class="muted">{{ agent.state === 'working' ? agent.activity : lines[agent.state] }}</span></span>
    </li>
  </ul>
</template>

<style scoped>
.agents { display: grid; gap: 20px; margin: 0; padding: 0; list-style: none; }
li { display: flex; align-items: center; gap: 14px; }
li b, li .muted { display: block; }
.agent { position: relative; display: grid; place-items: center; width: 42px; height: 42px; flex: none; border-radius: 50%; background: #f1f4fa; color: #7c88a5; transition: background .3s, color .3s; }
.agent.done { background: var(--green-tint); color: var(--green); }
.agent.working { background: var(--c-tint); color: var(--c); }
.agent.working::after { content: ''; position: absolute; inset: -4px; border: 2px solid transparent; border-top-color: currentColor; border-radius: 50%; animation: turn 1s linear infinite; }
@keyframes turn { to { transform: rotate(360deg); } }
</style>
