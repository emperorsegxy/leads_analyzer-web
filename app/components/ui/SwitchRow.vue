<script setup lang="ts">
import type { Color } from '#shared/contract'
import type { IconName } from '~/utils/icons'

defineProps<{ title: string, note?: string, icon?: IconName, color?: Color, disabled?: boolean }>()
const on = defineModel<boolean>({ required: true })
</script>

<template>
  <label class="switch-row" :class="{ disabled }">
    <IconTile v-if="icon" :icon="icon" :color="color" :size="40" />
    <span class="grow"><b>{{ title }}</b><span v-if="note" class="muted small">{{ note }}</span></span>
    <!-- Bound one way: the parent decides whether the change sticks. -->
    <input type="checkbox" role="switch" :checked="on" :disabled="disabled" @change="on = !on; ($event.target as HTMLInputElement).checked = on">
    <span class="track" aria-hidden="true" />
  </label>
</template>

<style scoped>
.switch-row { position: relative; display: flex; align-items: center; gap: 14px; padding: 12px 0; border-top: 1px solid var(--line); cursor: pointer; }
.disabled { cursor: not-allowed; opacity: .6; }
b, .small { display: block; }
input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: inherit; }
.track { position: relative; width: 46px; height: 28px; flex: none; border-radius: 99px; background: var(--line-strong); transition: background .35s; }
.track::after { content: ''; position: absolute; top: 3px; left: 3px; width: 22px; height: 22px; border-radius: 99px; background: #fff; box-shadow: 0 2px 6px rgb(16 27 59 / 20%); transition: transform .45s var(--spring), width .2s; }
.switch-row:not(.disabled):active .track::after { width: 26px; }
input:checked + .track { background: var(--green); }
input:checked + .track::after { transform: translateX(18px); }
.switch-row:not(.disabled):active input:checked + .track::after { transform: translateX(14px); }
input:focus-visible + .track { outline: 2px solid var(--primary); outline-offset: 3px; }
</style>
