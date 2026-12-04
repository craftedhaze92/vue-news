import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'

/** fixture 목록의 제목 순서입니다. 화면 순서가 API 응답 순서와 같은지 비교합니다. */
function fixtureTitles(category: string): string[] {
  const raw: unknown = JSON.parse(
    readFileSync(new URL(`../fixtures/hn/${category}/1.json`, import.meta.url), 'utf8'),
  )
  if (!Array.isArray(raw)) throw new Error(`fixture ${category} is not an array`)
  return raw.map((item: { title: string }) => item.title.trim())
}

const LABELS = { news: 'News', ask: 'Ask', jobs: 'Jobs' } as const

test.describe('REQ-001 카테고리 목록 조회', () => {
  for (const category of ['news', 'ask', 'jobs'] as const) {
    test(`AC-001-1 /${category} 직접 접근 시 응답 순서대로 목록을 표시하고 현재 탭을 구분한다`, async ({ page }) => {
      await page.goto(`/${category}`)

      await expect(page.locator('.story .title')).toHaveText(fixtureTitles(category))
      await expect(page.getByRole('link', { name: LABELS[category], exact: true }))
        .toHaveAttribute('aria-current', 'page')
    })
  }

  test('AC-001-3 / 접속 시 /news로 이동한다', async ({ page }) => {
    await page.goto('/')

    await expect(page).toHaveURL(/\/news$/)
    await expect(page.locator('.story')).toHaveCount(30)
  })

  // 2-4에서 실제로 발생했던 문제(재요청, 하이드레이션 불일치)의 회귀를 막습니다.
  test('SSR 결과를 재사용해 하이드레이션 후 목록 API를 다시 요청하지 않는다', async ({ page }) => {
    const apiCalls: string[] = []
    const warnings: string[] = []
    page.on('request', (r) => {
      if (new URL(r.url()).pathname.startsWith('/api/')) apiCalls.push(r.url())
    })
    page.on('console', (m) => {
      if (m.type() === 'error' || m.type() === 'warning') warnings.push(m.text())
    })

    await page.goto('/news')
    await page.waitForLoadState('networkidle')

    await expect(page.locator('.story')).toHaveCount(30)
    expect(apiCalls).toEqual([])
    expect(warnings).toEqual([])
  })
})
