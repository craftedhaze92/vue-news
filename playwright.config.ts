import { defineConfig, devices } from '@playwright/test'

const PORT = 3100

/**
 * Vercel의 Node 22 런타임에서는 require()로 ES Module을 불러오는 기능(require(esm))이 동작하지 않아
 * 운영 배포에서만 BFF가 실패했습니다(ERR_REQUIRE_ESM, 개발 로그 사례 23). 로컬 Node 22.12 이상은 이 기능이 켜져 있어
 * 문제가 드러나지 않으므로, 지원되는 Node에서는 기능을 끄고 서버를 실행해 같은 조건으로 검증합니다.
 */
const STRICT_ESM_FLAG = '--no-experimental-require-module'
const nodeFlags = process.allowedNodeEnvironmentFlags.has(STRICT_ESM_FLAG) ? `${STRICT_ESM_FLAG} ` : ''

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
    command: `node ${nodeFlags}.output/server/index.mjs`,
    url: `http://localhost:${PORT}/news`,
    env: { PORT: String(PORT), NUXT_HN_MODE: 'fixture' },
    reuseExistingServer: !process.env.CI,
  },
})
