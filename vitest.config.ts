import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

// Nuxt 런타임이 필요 없는 순수 로직(서버 유틸리티, 앱 유틸리티)만 검증합니다.
export default defineConfig({
  resolve: {
    alias: {
      '#shared': fileURLToPath(new URL('./shared', import.meta.url)),
    },
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
  },
})
