export default defineNuxtConfig({
  compatibilityDate: '2026-12-04',
  modules: ['@nuxt/eslint', '@pinia/nuxt'],
  devtools: { enabled: false },

  typescript: {
    strict: true,
  },

  // 서버 단계에서 리다이렉트하므로 직접 접근에도 동작합니다 (AC-001-3).
  routeRules: {
    '/': { redirect: '/news' },
    // 기존 Vue 2 앱의 공유 링크(…/index.html) 호환 (M-8)
    '/index.html': { redirect: '/news' },
  },

  // NUXT_HN_MODE 등 환경 변수로 덮어쓸 수 있습니다. 운영 환경 기본값은 live입니다 (NFR-009).
  runtimeConfig: {
    hnMode: 'live',
    hnApiBase: 'https://api.hnpwa.com/v0',
    hnFixtureDir: 'tests/fixtures/hn',
    hnSyntheticDir: 'tests/fixtures/synthetic',
  },

  app: {
    head: {
      htmlAttrs: { lang: 'ko' },
      title: 'Vue News',
      link: [{ rel: 'icon', href: '/favicon.ico' }],
    },
  },
})
