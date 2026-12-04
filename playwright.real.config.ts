import { defineConfig, devices } from '@playwright/test'

const PORT = 3101

/**
 * 실제 HNPWA API를 사용하는 스모크 테스트입니다 (spec 7.1절 E-R, TC-REAL).
 * 외부 API 상태에 따라 결과가 달라지므로 기본 E2E(`pnpm test:e2e`)와 분리하고, 필요할 때만 실행합니다.
 * 1회 실행 시 HNPWA 요청은 약 4회입니다(목록 3회, 상세 1회).
 * 서버 준비 확인에는 외부 API를 호출하지 않는 정적 파일을 사용합니다.
 */
export default defineConfig({
  testDir: 'tests/e2e-real',
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'off',
  },
  projects: [{ name: 'chromium-real', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'node .output/server/index.mjs',
    url: `http://localhost:${PORT}/favicon.ico`,
    env: { PORT: String(PORT), NUXT_HN_MODE: 'live' },
    reuseExistingServer: false,
    timeout: 30_000,
  },
})
