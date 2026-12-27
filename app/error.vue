<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{ error: NuxtError }>()
const missing = computed(() => (props.error.status ?? props.error.statusCode) === 404)
</script>

<template>
  <div class="wrap">
    <main class="card">
      <IconTile :icon="missing ? 'research' : 'warning'" :color="missing ? 'blue' : 'coral'" :size="72" />
      <h1>{{ missing ? 'That page isn’t here' : 'This page didn’t load' }}</h1>
      <p class="muted">{{ missing ? 'The address may have changed.' : 'Nothing you saved was lost. Try the dashboard, then come back.' }}</p>
      <button type="button" class="btn primary" @click="clearError({ redirect: '/' })">Go to the dashboard</button>
    </main>
  </div>
</template>

<style scoped>
.wrap { display: grid; align-content: center; justify-items: center; min-height: 100dvh; }
main { display: grid; justify-items: center; gap: 10px; width: 100%; max-width: 480px; padding-block: 48px; text-align: center; }
h1 { margin-top: 10px; }
.btn { margin-top: 12px; }
</style>
