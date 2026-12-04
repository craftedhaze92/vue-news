import { defineConfig, devices } from '@playwright/test'

const PORT = 3101

// playwright.config.ts와 같은 이유로 require(esm)을 끄고 실행합니다 (사례 23).
const STRICT_ESM_FLAG = '--no-experimental-require-module'
const nodeFlags = process.allowedNodeEnvironmentFlags.has(STRICT_ESM_FLAG) ? `${STRICT_ESM_FLAG} ` : ''

/**
 * 실제 HNPWA API를 사용하는 스모크 테스트입니다 (spec 7.1절 E-R, TC-REAL).
 * 외부 API 상태에 따라 결과가 달라지므로 기본 E2E(`pnpm test:e2e`)와 분리하고, 필요할 때만 실행합니다.
 * 1회 실행 시 HNPWA 요청은 약 6회입니다(목록 3회, 2페이지 1회, 상세 1회, 여유 1회).
 *
 * - 기본: 로컬 프로덕션 빌드를 live 모드로 실행해 테스트합니다. 서버 준비 확인에는 외부 API를 호출하지 않는 정적 파일을 씁니다.
 * - `BASE_URL`을 지정하면 로컬 서버를 띄우지 않고 그 주소(예: Vercel 배포 URL)를 테스트합니다.
 */
const externalBaseUrl = process.env.BASE_URL

export default defineConfig({
  testDir: 'tests/e2e-real',
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: externalBaseUrl ?? `http://localhost:${PORT}`,
    trace: 'off',
  },
  projects: [{ name: 'chromium-real', use: { ...devices['Desktop Chrome'] } }],
  webServer: externalBaseUrl
    ? undefined
    : {
        command: `node ${nodeFlags}.output/server/index.mjs`,
        url: `http://localhost:${PORT}/favicon.ico`,
        env: { PORT: String(PORT), NUXT_HN_MODE: 'live' },
        reuseExistingServer: false,
        timeout: 30_000,
      },
})
