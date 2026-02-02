// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2024-11-01',
  devtools: { enabled: true },

  runtimeConfig: {
    public: {
      backendUrl: process.env.BACKEND_URL || 'https://aivcs-api-ai-production.up.railway.app'
    }
  },

  app: {
    head: {
      title: 'Speech-to-Text Form Filling',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'description', content: 'Real-time speech transcription with AI-powered form filling' }
      ]
    }
  },

  css: ['~/assets/css/main.css']
})
