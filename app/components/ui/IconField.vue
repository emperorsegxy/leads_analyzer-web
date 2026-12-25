<script setup lang="ts">
import type { Color } from '#shared/contract'
import type { IconName } from '~/utils/icons'

defineProps<{ label: string, icon: IconName, color: Color, type?: string, placeholder?: string, error?: string, hint?: string | null, required?: boolean }>()
const value = defineModel<string>({ required: true })
const id = useId()
</script>

<template>
  <div class="icon-field" :data-color="color">
    <label class="label" :for="id">{{ label }}</label>
    <div class="box">
      <input :id="id" v-model="value" class="field" :type="type ?? 'text'" :placeholder="placeholder" :required="required" :aria-invalid="!!error" :aria-describedby="error ? `${id}-error` : hint ? `${id}-hint` : undefined">
      <AppIcon :name="icon" :size="19" />
    </div>
    <p v-if="error" :id="`${id}-error`" class="error small">{{ error }}</p>
    <Transition name="hint"><p v-if="hint && !error" :id="`${id}-hint`" class="hint small" role="status"><AppIcon name="warning" :size="15" />{{ hint }}</p></Transition>
  </div>
</template>

<style scoped>
.box { position: relative; }
.field { padding-left: 44px; }
.field[aria-invalid="true"] { border-color: var(--coral-fill); }
.box :deep(svg) { position: absolute; top: 14px; left: 14px; color: var(--c); pointer-events: none; transition: transform .35s var(--spring); }
.box:focus-within :deep(svg) { transform: scale(1.2) rotate(-6deg); }
.error { margin-top: 5px; color: #b0202d; }
.hint { display: flex; align-items: center; gap: 8px; margin-top: 8px; padding: 8px 12px; border-radius: 12px; background: var(--amber-tint); color: var(--ink-soft); }
.hint svg { flex: none; color: var(--amber); }
.hint-enter-active { transition: opacity .3s, transform .45s var(--ease); }
.hint-enter-from { opacity: 0; transform: translateY(-6px); }
</style>
