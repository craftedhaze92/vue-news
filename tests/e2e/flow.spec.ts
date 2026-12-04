import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { fixtureTitles, setScenario, trackApiCalls } from './helpers'

// 목록이 화면보다 길어 스크롤이 생기도록 높이를 줄입니다.
test.use({ viewport: { width: 1280, height: 500 } })

const ASK_TITLES = fixtureTitles('ask')
const TARGET_INDEX = 12
const TARGET_TITLE = ASK_TITLES[TARGET_INDEX] ?? ''

const scrollY = (page: Page) => page.evaluate(() => window.scrollY)

/** 목록에서 대상 게시글이 보이도록 스크롤한 뒤 그 위치를 반환합니다. */
async function scrollToTarget(page: Page): Promise<number> {
  await page.getByRole('link', { name: TARGET_TITLE }).scrollIntoViewIfNeeded()
  await page.evaluate(() => window.scrollBy(0, 100))
  return scrollY(page)
}

test.describe('F-1 카테고리 탐색 → 게시글 확인 → 목록 복귀', () => {
  test('AC-011-1, AC-011-2, AC-011-7 뒤로가기로 복귀하면 요청 없이 목록을 표시하고 위치와 포커스를 복원한다 (B-10)', async ({ page }) => {
    const calls = trackApiCalls(page)
    await page.goto('/')
    await page.getByRole('link', { name: 'Ask', exact: true }).click()
    await expect(page.locator('.story .title').first()).toHaveText(ASK_TITLES[0] ?? '')
    const before = await scrollToTarget(page)
    expect(before).toBeGreaterThan(0)

    await page.getByRole('link', { name: TARGET_TITLE }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(TARGET_TITLE)
    const listCalls = calls.filter(c => c.startsWith('/api/stories/')).length

    await page.goBack()

    await expect(page).toHaveURL(/\/ask$/)
    const target = page.getByRole('link', { name: TARGET_TITLE })
    await expect(target).toBeFocused()
    await expect(page.locator('.story.highlighted')).toContainText(TARGET_TITLE)
    await expect.poll(() => scrollY(page)).toBe(before)
    await expect(target).toBeInViewport()
    expect(calls.filter(c => c.startsWith('/api/stories/')).length).toBe(listCalls)
  })

  test('AC-004-6 "목록으로" 링크는 왔던 목록으로 돌아가며 위치와 포커스를 복원한다', async ({ page }) => {
    await page.goto('/ask')
    const before = await scrollToTarget(page)
    await page.getByRole('link', { name: TARGET_TITLE }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(TARGET_TITLE)

    await page.getByRole('link', { name: '← 목록으로' }).click()

    await expect(page).toHaveURL(/\/ask$/)
    await expect(page.getByRole('link', { name: TARGET_TITLE })).toBeFocused()
    await expect.poll(() => scrollY(page)).toBe(before)
    // 히스토리에 목록이 중복으로 쌓이지 않았으므로, 한 번 더 뒤로가면 목록 이전 화면이 아니라 시작 지점입니다.
    expect(await page.evaluate(() => history.length)).toBeLessThanOrEqual(3)
  })

  test('AC-004-6 URL로 상세에 직접 들어오면 "목록으로" 링크는 News로 이동한다', async ({ page }) => {
    await page.goto(`/item/50405250`)

    await page.getByRole('link', { name: '← 목록으로' }).click()

    await expect(page).toHaveURL(/\/news$/)
    await expect(page.locator('.story')).toHaveCount(30)
  })

  test('AC-011-7 게시글을 선택한 카테고리가 아닌 목록에서는 포커스를 복원하지 않는다 (M-2)', async ({ page }) => {
    // 50405250은 Ask 1페이지와 News 1페이지에 모두 있는 게시글입니다.
    await page.goto('/ask')
    await page.getByRole('link', { name: ASK_TITLES[0] ?? '' }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(ASK_TITLES[0] ?? '')

    await page.getByRole('link', { name: 'News', exact: true }).click()
    await expect(page.locator('.story .title').first()).toHaveText(fixtureTitles('news')[0] ?? '')

    await expect(page.locator('.story.highlighted')).toHaveCount(0)
    await expect(page.locator('[data-story-id="50405250"] .title a')).not.toBeFocused()
  })

  test('AC-011-7 외부 원문 링크(새 탭)는 선택으로 기록하지 않는다 (M-2)', async ({ page, context }) => {
    await page.goto('/news')
    const external = page.locator('.story').first().locator('.title a')
    const popup = context.waitForEvent('page')
    await external.click()
    await (await popup).close()

    // 다른 화면(작성자 정보)에 다녀옵니다.
    await page.locator('.story').nth(1).locator('.meta a').click()
    await expect(page).toHaveURL(/\/user\//)
    await page.goBack()
    await expect(page.locator('.story .title').first()).toHaveText(fixtureTitles('news')[0] ?? '')

    await expect(page.locator('.story.highlighted')).toHaveCount(0)
    await expect(external).not.toBeFocused()
  })

  test('AC-011-4 툴바로 다른 카테고리에 이동하면 맨 위에서 시작한다', async ({ page }) => {
    await page.goto('/ask')
    await scrollToTarget(page)

    await page.getByRole('link', { name: 'Jobs', exact: true }).click()

    await expect(page.locator('.story .title').first()).toHaveText(fixtureTitles('jobs')[0] ?? '')
    await expect.poll(() => scrollY(page)).toBe(0)
  })

  test('AC-011-5 캐시가 유효할 때 현재 탭을 반복해서 눌러도 요청과 오류가 없다', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', e => errors.push(e.message))
    await page.goto('/news')
    await page.waitForLoadState('networkidle')
    const calls = trackApiCalls(page)

    const news = page.getByRole('link', { name: 'News', exact: true })
    for (let i = 0; i < 5; i++) await news.click()
    await page.waitForTimeout(500)

    expect(calls).toEqual([])
    expect(errors).toEqual([])
    await expect(page.locator('.story')).toHaveCount(30)
  })

  test('AC-011-3 캐시가 만료되면 캐시 목록을 먼저 표시하고 백그라운드에서 1회 갱신한다', async ({ page, context }) => {
    await page.clock.install()
    await page.goto('/news')
    await page.getByRole('link', { name: 'Ask', exact: true }).click()
    await expect(page.locator('.story .title').first()).toHaveText(ASK_TITLES[0] ?? '')
    await page.clock.fastForward(61_000)
    await setScenario(context, 'news=delay:1500')
    const calls = trackApiCalls(page)

    await page.getByRole('link', { name: 'News', exact: true }).click()

    // 갱신 응답(1.5초 지연)이 오기 전에 캐시 목록이 이미 표시됩니다.
    await expect(page.locator('.story')).toHaveCount(30)
    await expect(page.getByRole('status')).toHaveCount(0)
    await expect.poll(() => calls).toEqual(['/api/stories/news'])
  })
})
