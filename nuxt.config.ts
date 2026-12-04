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

  nitro: {
    externals: {
      // sanitize-html(CommonJS)이 htmlparser2 12(ES Module 전용)를 require()로 불러옵니다.
      // Vercel의 Node 22 런타임은 require(esm)을 지원하지 않아 모든 BFF가 ERR_REQUIRE_ESM으로 실패했습니다.
      // 두 패키지를 서버 번들에 포함하면 빌드 단계에서 모듈 연결이 변환되어 실행 환경과 무관하게 동작합니다 (사례 23).
      inline: ['sanitize-html', 'htmlparser2'],
    },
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
