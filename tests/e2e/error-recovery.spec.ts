import { expect, test } from '@playwright/test'
import { fixtureTitles, setScenario, trackApiCalls } from './helpers'

test.describe('REQ-007 오류 복구', () => {
  test('AC-007-9 오류가 났던 카테고리에 다시 들어오면 자동으로 다시 요청한다 (R-6)', async ({ page, context }) => {
    await setScenario(context, 'ask=500')
    const calls = trackApiCalls(page)

    await page.goto('/news')
    await page.getByRole('link', { name: 'Ask', exact: true }).click()
    await expect(page.getByRole('button', { name: '다시 시도' })).toBeVisible()

    // 원인이 해결된 뒤 다른 카테고리를 거쳐 돌아옵니다.
    await context.clearCookies()
    await page.getByRole('link', { name: 'News', exact: true }).click()
    await expect(page.locator('.story .title').first()).toHaveText(fixtureTitles('news')[0] ?? '')
    const before = calls.length
    await page.getByRole('link', { name: 'Ask', exact: true }).click()

    // 목록 개수만 보면 이전 화면(News)의 30건으로도 통과하므로, Ask 목록의 첫 제목으로 확인합니다.
    await expect(page.locator('.story .title').first()).toHaveText(fixtureTitles('ask')[0] ?? '')
    expect(calls.slice(before)).toEqual(['/api/stories/ask'])
  })

  test('D-12 SSR에서 실패하면 자동 재요청 없이 오류 안내를 표시하고, 재시도로 복구한다 (B-03)', async ({ page, context }) => {
    await setScenario(context, 'news=500')
    const calls = trackApiCalls(page)
    const warnings: string[] = []
    page.on('console', (m) => {
      if (m.text().includes('Hydration')) warnings.push(m.text())
    })

    await page.goto('/news')
    await page.waitForLoadState('networkidle')
    await expect(page.getByRole('alert')).toContainText('내용을 불러오지 못했습니다')
    expect(calls).toEqual([])
    expect(warnings).toEqual([])

    await context.clearCookies()
    await page.getByRole('button', { name: '다시 시도' }).click()

    await expect(page.locator('.story')).toHaveCount(30)
    expect(calls).toEqual(['/api/stories/news'])
  })
})
