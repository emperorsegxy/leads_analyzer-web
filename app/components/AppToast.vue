<script setup lang="ts">
const { message } = useToast()
</script>

<template>
  <div class="holder" role="status">
    <Transition name="pop"><span v-if="message" class="toast">{{ message }}</span></Transition>
  </div>
</template>

<style scoped>
.holder { position: fixed; inset: auto 16px 24px; z-index: 50; display: grid; place-items: center; pointer-events: none; }
.toast { padding: 13px 22px; border-radius: 99px; background: var(--ink); color: #fff; }
</style>
