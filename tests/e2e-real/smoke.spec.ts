import { expect, test } from '@playwright/test'

// 실제 데이터는 계속 바뀌므로 구체적인 제목이나 개수 대신 구조와 동작을 확인합니다.

test.describe('TC-REAL 실제 HNPWA 스모크 테스트', () => {
  for (const category of ['news', 'ask', 'jobs'] as const) {
    test(`AC-001-1 /${category} 목록을 표시한다`, async ({ page }) => {
      const response = await page.goto(`/${category}`)

      expect(response?.status()).toBe(200)
      await expect(page.locator('.story').first()).toBeVisible()
      await expect(page.getByRole('alert')).toHaveCount(0)
      await expect(page.locator('main')).not.toContainText('undefined')
    })
  }

  test('AC-013-1 News 목록 끝까지 스크롤하면 2페이지를 이어 붙인다', async ({ page }) => {
    await page.goto('/news')
    const stories = page.locator('.story')
    const firstPageCount = await stories.count()
    expect(firstPageCount).toBeGreaterThan(0)

    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))

    await expect.poll(() => stories.count()).toBeGreaterThan(firstPageCount)
    await expect(page.getByRole('alert')).toHaveCount(0)
  })

  test('AC-004-1, AC-010-4 Ask 게시글 상세를 표시하고 본문을 안전한 형태로 렌더링한다', async ({ page }) => {
    await page.goto('/ask')
    const firstLink = page.locator('.story .title a').first()
    const title = (await firstLink.innerText()).trim()

    await firstLink.click()

    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title)
    await expect(page.getByRole('alert')).toHaveCount(0)
    const content = page.locator('.content')
    await expect(content.locator('script, style, iframe, img')).toHaveCount(0)
    const links = content.locator('a')
    for (let i = 0; i < await links.count(); i++) {
      await expect(links.nth(i)).toHaveAttribute('rel', 'noopener noreferrer nofollow')
      await expect(links.nth(i)).toHaveAttribute('href', /^https?:\/\//)
    }
  })
})
