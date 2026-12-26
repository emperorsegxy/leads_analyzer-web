<script setup lang="ts">
import type { LeadDetails } from '#shared/contract'

defineProps<{ fields: typeof mainFields, errors: Partial<Record<DetailName, string>>, hints?: Partial<Record<DetailName, string | null>>, required?: boolean }>()
const details = defineModel<LeadDetails>({ required: true })
</script>

<template>
  <div class="fields"><IconField v-for="field in fields" :key="field.name" v-model="details[field.name]" v-bind="field" :class="{ wide: field.wide }" :error="errors[field.name]" :hint="hints?.[field.name]" :required="required" /></div>
</template>

<style scoped>
.fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px; align-items: start; }
.wide { grid-column: 1 / -1; }
@media (max-width: 720px) { .fields { grid-template-columns: minmax(0, 1fr); } }
</style>
