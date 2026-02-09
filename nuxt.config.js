export default defineNuxtConfig({
  devtools: { enabled: true },

  modules: [
    '@nuxtjs/tailwindcss',
    '@nuxt/image'
  ],

  css: ['~/assets/css/main.css'],

  tailwindcss: {
    cssPath: '~/assets/css/main.css'
  },

  runtimeConfig: {
    public: {
      strapiUrl: 'http://localhost:1337',
      strapiEnabled: false
    }
  },

  compatibilityDate: '2024-11-01'
})
