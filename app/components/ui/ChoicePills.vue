<script setup lang="ts" generic="T extends string">
const props = defineProps<{ label: string, options: { value: T, name: string }[], disabled?: boolean }>()
const chosen = defineModel<T | null>({ required: true })
const index = computed(() => props.options.findIndex(o => o.value === chosen.value))
</script>

<template>
  <div class="pills" role="group" :aria-label="label" :style="{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }" :class="{ disabled }">
    <span class="thumb" aria-hidden="true" :style="{ width: `calc((100% - 8px) / ${options.length})`, transform: `translateX(${Math.max(0, index) * 100}%)`, opacity: index < 0 ? 0 : 1 }" />
    <button v-for="option in options" :key="option.value" type="button" :disabled="disabled" :aria-pressed="option.value === chosen" @click="chosen = option.value">
      {{ option.name }}
    </button>
  </div>
</template>

<style scoped>
.pills { position: relative; display: grid; padding: 4px; border-radius: 15px; background: #eaeff8; }
.disabled { opacity: .55; }
button { position: relative; min-height: 44px; padding: 0 4px; border: 0; background: none; color: var(--grey); font-weight: 500; cursor: pointer; transition: color .3s; }
button:disabled { cursor: not-allowed; }
button[aria-pressed="true"] { color: var(--ink); }
.thumb { position: absolute; top: 4px; bottom: 4px; left: 4px; border-radius: 12px; background: #fff; box-shadow: 0 4px 14px rgb(37 58 120 / 12%); transition: transform .5s var(--ease), opacity .3s; }
@media (max-width: 720px) { button { font-size: 13px; } }
</style>
