import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'
import { fixtureTitles, setScenario } from './helpers'

const MIN_TARGET = 44 // AC-012-2

/**
 * 모바일 에뮬레이션(isMobile)에서는 내용이 넘치면 브라우저가 레이아웃 폭을 넓혀 window.innerWidth도 함께 커집니다.
 * 그래서 innerWidth가 아니라 설정한 뷰포트 폭(375px)과 비교합니다.
 */
async function hasHorizontalOverflow(page: Page): Promise<boolean> {
  const viewportWidth = page.viewportSize()?.width ?? 0
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth)
  return scrollWidth > viewportWidth
}

async function expectTouchTarget(locator: Locator) {
  const box = await locator.boundingBox()
  expect(box, 'element must be visible').not.toBeNull()
  expect(box?.width ?? 0).toBeGreaterThanOrEqual(MIN_TARGET)
  expect(box?.height ?? 0).toBeGreaterThanOrEqual(MIN_TARGET)
}

test.describe('REQ-012 모바일 뷰포트 (375×667)', () => {
  test('AC-012-1 F-1 전체 흐름에서 가로 스크롤이 생기지 않는다', async ({ page }) => {
    await page.goto('/')
    expect(await hasHorizontalOverflow(page)).toBe(false)

    await page.getByRole('link', { name: 'Ask', exact: true }).tap()
    const askTitle = fixtureTitles('ask')[0] ?? ''
    await expect(page.locator('.story .title').first()).toHaveText(askTitle)
    expect(await hasHorizontalOverflow(page)).toBe(false)

    await page.getByRole('link', { name: askTitle }).tap()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(askTitle)
    expect(await hasHorizontalOverflow(page)).toBe(false)

    await page.getByRole('link', { name: 'mtlynch', exact: true }).tap()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('mtlynch')
    expect(await hasHorizontalOverflow(page)).toBe(false)

    await page.goto('/unknown')
    expect(await hasHorizontalOverflow(page)).toBe(false)
  })

  test('AC-012-2 툴바 탭과 제목 링크의 터치 영역이 44×44px 이상이다', async ({ page }) => {
    await page.goto('/news')

    for (const name of ['News', 'Ask', 'Jobs']) {
      await expectTouchTarget(page.getByRole('link', { name, exact: true }))
    }
    const titles = page.locator('.story .title a')
    for (let i = 0; i < 10; i++) {
      await expectTouchTarget(titles.nth(i))
    }
  })

  test('AC-012-3 긴 제목과 긴 코드 블록이 레이아웃을 깨지 않고, 코드 블록은 내부에서 스크롤된다', async ({ page, context }) => {
    await setScenario(context, 'item/2=synthetic:item-long-pre')
    await page.goto('/item/2')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Synthetic')

    expect(await hasHorizontalOverflow(page)).toBe(false)
    const pre = page.locator('.content pre')
    const { scrollWidth, clientWidth, overflowX } = await pre.evaluate(el => ({
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth,
      overflowX: getComputedStyle(el).overflowX,
    }))
    expect(scrollWidth).toBeGreaterThan(clientWidth)
    expect(overflowX).toBe('auto')
  })
})
