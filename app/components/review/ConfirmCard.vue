<script setup lang="ts">
defineProps<{ title: string, detail: string }>()
const ticked = defineModel<boolean>({ required: true })
</script>

<template>
  <label class="confirm"><input v-model="ticked" type="checkbox"><span class="box" aria-hidden="true"><AppIcon name="tick" :size="17" /></span><span><b>{{ title }}</b><span class="muted">{{ detail }}</span></span></label>
</template>

<style scoped>
.confirm { position: relative; display: flex; align-items: center; gap: 14px; padding: 15px 18px; border-radius: 18px; background: #fff; box-shadow: var(--shadow); cursor: pointer; transition: background .35s, transform .35s var(--ease); }
.confirm:hover { transform: translateY(-2px); }
.confirm:has(:checked) { background: #effaf5; }
input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
.box { display: grid; place-items: center; width: 30px; height: 30px; flex: none; border: 1.5px solid #b7c2d9; border-radius: 11px; color: transparent; transition: background .25s, border-color .25s, transform .4s var(--spring); }
input:checked + .box { border-color: var(--green); background: var(--green); color: #fff; transform: scale(1.1) rotate(-4deg); }
input:focus-visible + .box { outline: 2px solid var(--primary); outline-offset: 3px; }
b, .muted { display: block; }
</style>
