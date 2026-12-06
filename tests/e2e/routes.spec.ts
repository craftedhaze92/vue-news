import { expect, test } from '@playwright/test'
import { trackApiCalls, waitForHydration } from './helpers'

test.describe('REQ-009 URL 직접 접근 및 잘못된 경로', () => {
  for (const path of ['/ask', '/item/50405250', '/user/mtlynch']) {
    test(`AC-009-1 ${path} 직접 접근과 새로고침에서 같은 화면을 표시한다`, async ({ page }) => {
      const first = await page.goto(path)
      expect(first?.status()).toBe(200)
      const main = page.locator('main')
      await expect(main).not.toContainText('불러오는 중')
      const before = await main.innerText()

      await page.reload()

      await expect.poll(() => main.innerText()).toBe(before)
    })
  }

  test('AC-009-2 정의되지 않은 경로는 404 안내와 목록 링크를 표시한다 (B-09)', async ({ page }) => {
    const response = await page.goto('/unknown')

    expect(response?.status()).toBe(404)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('페이지를 찾을 수 없습니다')
    await page.getByRole('link', { name: '목록으로 이동' }).click()
    await expect(page).toHaveURL(/\/news$/)
    await expect(page.locator('.story')).toHaveCount(30)
  })

  test('AC-009-3 숫자가 아닌 게시글 ID는 API를 호출하지 않고 404를 표시한다', async ({ page }) => {
    const calls = trackApiCalls(page)
    const response = await page.goto('/item/abc')

    expect(response?.status()).toBe(404)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('페이지를 찾을 수 없습니다')
    expect(calls).toEqual([])
  })

  test('AC-009-4 존재하지 않는 게시글은 404와 안내, 목록 링크를 표시하고 재시도 버튼은 없다 (B-08)', async ({ page }) => {
    const response = await page.goto('/item/99999999999')

    expect(response?.status()).toBe(404)
    await expect(page.getByRole('alert')).toContainText('게시글을 찾을 수 없습니다')
    await expect(page.getByRole('link', { name: '목록으로 이동' })).toBeVisible()
    await expect(page.getByRole('button', { name: '다시 시도' })).toHaveCount(0)
  })

  test('AC-009-4 "찾을 수 없음" 화면의 목록 링크는 마지막으로 본 목록으로 이동한다 (M-4)', async ({ page }) => {
    await page.goto('/ask')
    await expect(page.locator('.story').first()).toBeVisible()
    // 라우터가 popstate를 처리하려면 하이드레이션이 끝나야 합니다. SSR 목록은 그 전에 이미 보입니다.
    await waitForHydration(page)
    await page.evaluate(() => {
      history.pushState({}, '', '/item/99999999999')
      dispatchEvent(new PopStateEvent('popstate'))
    })
    await expect(page.getByRole('alert')).toContainText('게시글을 찾을 수 없습니다')

    await page.getByRole('link', { name: '목록으로 이동' }).click()

    await expect(page).toHaveURL(/\/ask$/)
  })

  test('AC-004-6 "목록으로" 링크를 Ctrl(macOS는 Cmd)+클릭하면 새 탭으로 열리고 현재 화면은 유지된다 (M-3)', async ({ page, context }) => {
    await page.goto('/item/50405250')
    const popup = context.waitForEvent('page')

    await page.getByRole('link', { name: '← 목록으로' }).click({ modifiers: ['ControlOrMeta'] })

    const opened = await popup
    await opened.waitForLoadState()
    expect(new URL(opened.url()).pathname).toBe('/news')
    await expect(page).toHaveURL(/\/item\/50405250$/)
  })

  test('AC-009-5 존재하지 않는 사용자는 404와 안내를 표시한다', async ({ page }) => {
    const response = await page.goto('/user/nobody_here')

    expect(response?.status()).toBe(404)
    await expect(page.getByRole('alert')).toContainText('사용자를 찾을 수 없습니다')
  })
})
