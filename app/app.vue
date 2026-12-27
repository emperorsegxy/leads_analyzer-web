<template>
  <NuxtLoadingIndicator color="var(--primary)" error-color="var(--coral)" :throttle="150" />
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
  <AppToast />
</template>
