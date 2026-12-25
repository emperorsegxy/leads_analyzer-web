<script setup lang="ts">
const props = defineProps<{ value: number }>()
const shown = useCountUp(() => props.value)
</script>

<template>
  <span><span aria-hidden="true">{{ shown }}</span><span class="sr">{{ value }}</span></span>
</template>

<style scoped>
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
</style>
