export default defineNuxtConfig({
  compatibilityDate: '2026-12-04',
  modules: ['@nuxt/eslint'],
  devtools: { enabled: false },

  typescript: {
    strict: true,
  },

  // NUXT_HN_MODE 등 환경 변수로 덮어쓸 수 있습니다. 운영 환경 기본값은 live입니다 (NFR-009).
  runtimeConfig: {
    hnMode: 'live',
    hnApiBase: 'https://api.hnpwa.com/v0',
    hnFixtureDir: 'tests/fixtures/hn',
  },

  app: {
    head: {
      htmlAttrs: { lang: 'ko' },
      title: 'Vue News',
      link: [{ rel: 'icon', href: '/favicon.ico' }],
    },
  },
})
