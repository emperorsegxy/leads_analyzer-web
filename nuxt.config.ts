export default defineNuxtConfig({
  compatibilityDate: '2026-12-01',
  modules: ['nuxt-auth-utils'],
  css: ['@fontsource-variable/geist/index.css', '~/assets/css/tokens.css', '~/assets/css/base.css'],
  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      title: 'Leads Analyzer',
      meta: [{ name: 'viewport', content: 'width=device-width, initial-scale=1' }],
    },
    pageTransition: { name: 'page', mode: 'out-in' },
  },
  components: [{ path: '~/components', pathPrefix: false }],
  runtimeConfig: {
    // Set NUXT_API_BASE to the layer in front of the engine. Empty means no backend yet.
    apiBase: '',
    apiToken: '',
    public: {
      // Sample data and one-click sample sign-in. On in development, off in production.
      sampleMode: process.env.NODE_ENV !== 'production',
    },
  },
  typescript: { strict: true },
})
