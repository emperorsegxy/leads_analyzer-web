<template>
  <div class="wrap plain">
    <slot />
  </div>
</template>

<style scoped>
/* Sits in the middle of the window, and scrolls normally when the window is too short. */
.plain { display: grid; grid-template-columns: minmax(0, 1fr); align-content: center; min-height: 100dvh; padding-block: 32px; }
</style>
