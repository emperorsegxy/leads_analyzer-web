<script setup lang="ts">
import type { Color } from '#shared/contract'
import type { IconName } from '~/utils/icons'

defineProps<{ label: string, icon: IconName, color: Color, type?: string, placeholder?: string, error?: string, required?: boolean }>()
const value = defineModel<string>({ required: true })
const id = useId()
</script>

<template>
  <div class="icon-field" :data-color="color">
    <label class="label" :for="id">{{ label }}</label>
    <div class="box">
      <input :id="id" v-model="value" class="field" :type="type ?? 'text'" :placeholder="placeholder" :required="required" :aria-invalid="!!error" :aria-describedby="error ? `${id}-error` : undefined">
      <AppIcon :name="icon" :size="19" />
    </div>
    <p v-if="error" :id="`${id}-error`" class="error small">{{ error }}</p>
  </div>
</template>

<style scoped>
.box { position: relative; }
.field { padding-left: 44px; }
.field[aria-invalid="true"] { border-color: var(--coral-fill); }
.box :deep(svg) { position: absolute; top: 14px; left: 14px; color: var(--c); pointer-events: none; transition: transform .35s var(--spring); }
.box:focus-within :deep(svg) { transform: scale(1.2) rotate(-6deg); }
.error { margin-top: 5px; color: #b0202d; }
</style>
