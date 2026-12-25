<script setup lang="ts">
defineProps<{ title: string, note: string }>()
</script>

<template>
  <main class="card next">
    <IconTile icon="spark" color="violet" :size="72" />
    <h1>{{ title }}</h1>
    <p class="muted">{{ note }}</p>
    <NuxtLink to="/" class="btn primary">Back to dashboard</NuxtLink>
  </main>
</template>

<style scoped>
.next { display: grid; justify-items: center; gap: 8px; margin-top: 24px; padding: 80px 24px; text-align: center; }
.btn { margin-top: 18px; }
</style>
