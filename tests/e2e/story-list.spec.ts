import { expect, test } from '@playwright/test'
import { fixtureTitles } from './helpers'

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

  test('AC-001-2 각 항목에 점수, 제목, 경과 시간, 작성자(또는 도메인)를 표시한다', async ({ page }) => {
    await page.goto('/news')
    const first = page.locator('.story').first()
    await expect(first.locator('.rank')).toHaveText('1')
    await expect(first.locator('.title')).toHaveText('They don\'t make \'em like that any more: Borland Turbo Pascal 7')
    await expect(first.locator('.meta')).toHaveText('2 hours ago by andsoitis')

    // 작성자가 없는 Jobs 항목은 도메인을 표시합니다.
    await page.goto('/jobs')
    await expect(page.locator('.story').first().locator('.meta')).toHaveText('a day ago by up.codes')
  })

  test('AC-001-4 모든 목록에서 점수 대신 순번을 1부터 표시한다', async ({ page }) => {
    for (const category of ['news', 'ask', 'jobs']) {
      await page.goto(`/${category}`)
      const ranks = await page.locator('.story .rank').allInnerTexts()
      expect(ranks).toEqual(Array.from({ length: 30 }, (_, i) => String(i + 1)))
    }
    // 목록에는 점수(첫 News 항목 66점)가 표시되지 않습니다.
    await page.goto('/news')
    await expect(page.locator('.story').first()).not.toContainText('66')
  })

  test('AC-008-2 점수가 없는 Jobs 게시글은 상세에서 점수를 표시하지 않는다', async ({ page }) => {
    await page.goto('/item/50395043')
    await expect(page.locator('.byline')).toContainText('a day ago')
    await expect(page.locator('.byline')).not.toContainText('points')
  })

  for (const path of ['/', '/index.html']) {
    test(`AC-001-3 ${path} 접속 시 /news로 이동한다`, async ({ page }) => {
      await page.goto(path)

      await expect(page).toHaveURL(/\/news$/)
      await expect(page.locator('.story')).toHaveCount(30)
    })
  }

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
