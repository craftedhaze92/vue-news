import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { fixtureTitles, setScenario } from './helpers'

const FIRST = {
  news: fixtureTitles('news')[0] ?? '',
  ask: fixtureTitles('ask')[0] ?? '',
  jobs: fixtureTitles('jobs')[0] ?? '',
}

const tab = (page: Page, name: 'News' | 'Ask' | 'Jobs') => page.getByRole('link', { name, exact: true })
const firstTitle = (page: Page) => page.locator('.story .title').first()

test.describe('REQ-002 카테고리 전환 정합성', () => {
  test('AC-002-1 늦게 도착한 이전 카테고리 응답이 현재 목록을 덮어쓰지 않는다 (B-04)', async ({ page, context }) => {
    await setScenario(context, 'ask=delay:2000,jobs=delay:200')
    await page.goto('/news')

    await tab(page, 'Ask').click()
    await tab(page, 'Jobs').click()
    await expect(firstTitle(page)).toHaveText(FIRST.jobs)

    // Ask 응답(2초)이 도착한 뒤에도 Jobs 목록이 유지되어야 합니다.
    await page.waitForTimeout(3000)
    await expect(page).toHaveURL(/\/jobs$/)
    await expect(firstTitle(page)).toHaveText(FIRST.jobs)
  })

  test('AC-002-2 응답을 기다리는 중 이전 카테고리로 돌아와도 목록이 맞고 로딩이 남지 않는다 (B-05)', async ({ page, context }) => {
    await setScenario(context, 'ask=delay:2000')
    await page.goto('/news')

    await tab(page, 'Ask').click()
    await tab(page, 'News').click()
    await page.waitForTimeout(3000)

    await expect(page).toHaveURL(/\/news$/)
    await expect(firstTitle(page)).toHaveText(FIRST.news)
    await expect(page.getByRole('status')).toHaveCount(0)
  })

  test('AC-002-3 빠르게 반복해서 전환해도 마지막 선택의 목록을 표시하고 오류가 없다', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', e => errors.push(e.message))
    await page.goto('/news')

    for (let round = 0; round < 5; round++) {
      for (const name of ['Ask', 'Jobs', 'News'] as const) {
        await tab(page, name).click()
        await page.waitForTimeout(100)
      }
    }

    await expect(page).toHaveURL(/\/news$/)
    await expect(firstTitle(page)).toHaveText(FIRST.news)
    await expect(page.getByRole('status')).toHaveCount(0)
    expect(errors).toEqual([])
  })
})
