import { defineConfig, devices } from '@playwright/test'

const PORT = 3100

/**
 * E2E는 프로덕션 빌드(.output)를 fixture 모드로 실행해 검증합니다 (spec 7.1절 E-M).
 * 실제 SSR과 하이드레이션 동작에 가장 가깝고, 외부 API 상태와 무관하게 재현됩니다.
 * 빌드는 `pnpm test:e2e`가 먼저 수행합니다.
 */
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'off',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] }, testIgnore: /mobile\.spec\.ts/ },
    {
      // REQ-012: 375×667 모바일 뷰포트. 이 환경에는 Chromium만 설치되어 있어 기기 프리셋 대신 직접 지정합니다.
      name: 'mobile',
      use: { browserName: 'chromium', viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
      testMatch: /mobile\.spec\.ts/,
    },
  ],
  webServer: {
    command: 'node .output/server/index.mjs',
    url: `http://localhost:${PORT}/news`,
    env: { PORT: String(PORT), NUXT_HN_MODE: 'fixture' },
    reuseExistingServer: !process.env.CI,
  },
})
