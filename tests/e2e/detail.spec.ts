import { expect, test } from '@playwright/test'
import { readFixture, setScenario, trackApiCalls } from './helpers'

interface RawItem { id: number, title: string, user: string }

function askItems(): RawItem[] {
  const raw = readFixture('ask/1.json')
  if (!Array.isArray(raw)) throw new Error('ask fixture is not an array')
  return raw
}

const [itemA, itemB] = askItems()
if (!itemA || !itemB) throw new Error('ask fixture needs at least 2 items')

test.describe('REQ-004 게시글 상세', () => {
  test('AC-004-1 텍스트형 게시글의 제목, 작성자, 경과 시간, 본문을 표시한다', async ({ page }) => {
    await page.goto(`/item/${itemA.id}`)

    await expect(page.getByRole('heading', { level: 1 })).toHaveText(itemA.title)
    await expect(page.getByRole('link', { name: itemA.user, exact: true })).toHaveAttribute('href', `/user/${itemA.user}`)
    await expect(page.locator('.byline')).toContainText('2 hours ago')
    await expect(page.locator('.content p').first()).toContainText('I love open-source software')
  })

  test('AC-004-2 다른 게시글 데이터가 도착하기 전까지 이전 게시글을 표시하지 않는다 (B-06)', async ({ page, context }) => {
    await setScenario(context, `item/${itemB.id}=delay:1500`)
    await page.goto('/ask')
    await page.getByRole('link', { name: itemA.title }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(itemA.title)
    await page.goBack()

    await page.getByRole('link', { name: itemB.title }).click()

    await expect(page.getByRole('status')).toBeVisible()
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(0)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(itemB.title)
  })

  test('AC-004-3 히스토리 이동으로 ID만 바뀌어도 새 게시글을 조회한다 (B-06a)', async ({ page }) => {
    const calls = trackApiCalls(page)
    await page.goto(`/item/${itemA.id}`)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(itemA.title)

    await page.evaluate((id) => {
      history.pushState({}, '', `/item/${id}`)
      dispatchEvent(new PopStateEvent('popstate'))
    }, itemB.id)

    await expect(page.getByRole('heading', { level: 1 })).toHaveText(itemB.title)
    expect(calls).toEqual([`/api/items/${itemB.id}`])
  })

  test('AC-004-4, AC-004-5 본문이 없는 외부 링크형 게시글은 원문 링크와 함께 표시된다', async ({ page }) => {
    await page.goto('/item/50405678')

    await expect(page.getByRole('heading', { level: 1 })).toContainText('Borland Turbo Pascal 7')
    const original = page.getByRole('link', { name: '원문 보기' })
    await expect(original).toHaveAttribute('href', 'https://kevinboone.me/tpwin.html')
    await expect(original).toHaveAttribute('rel', 'noopener noreferrer')
    await expect(page.locator('.content')).toBeEmpty()
  })

  test('AC-008-5 로딩 중에도 undefined가 노출되지 않는다 (B-07)', async ({ page, context }) => {
    await setScenario(context, `item/${itemB.id}=delay:1500`)
    await page.goto('/ask')
    await page.getByRole('link', { name: itemB.title }).click()
    await expect(page.getByRole('status')).toBeVisible()

    await expect(page.locator('main')).not.toContainText('undefined')
    await expect(page.locator('a[href*="undefined"]')).toHaveCount(0)
  })
})

test.describe('REQ-005 사용자 정보', () => {
  test('AC-005-1 사용자 ID, 가입 시점, karma를 표시한다', async ({ page }) => {
    await page.goto('/user/mtlynch')

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('mtlynch')
    await expect(page.locator('dl')).toContainText('9 years ago')
    await expect(page.locator('dl')).toContainText('15122')
  })

  test('AC-005-2 다른 사용자로 이동하면 이전 사용자 정보를 표시하지 않는다', async ({ page }) => {
    await page.goto('/user/mtlynch')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('mtlynch')

    await page.evaluate(() => {
      history.pushState({}, '', '/user/someone_else')
      dispatchEvent(new PopStateEvent('popstate'))
    })

    await expect(page.getByRole('alert')).toContainText('사용자를 찾을 수 없습니다')
    await expect(page.locator('main')).not.toContainText('mtlynch')
  })
})

test.describe('REQ-010 외부 HTML 안전 렌더링', () => {
  test('AC-010-1, AC-010-5 악성 본문의 스크립트가 실행되지 않고 하이드레이션 불일치가 없다', async ({ page, context }) => {
    await setScenario(context, 'item/1=synthetic:item-malicious')
    const warnings: string[] = []
    page.on('console', (m) => {
      if (m.type() === 'error' || m.type() === 'warning') warnings.push(m.text())
    })

    await page.goto('/item/1')
    await expect(page.locator('.content')).toContainText('safe italic ok link')
    await page.locator('.content p', { hasText: 'hover' }).hover()

    expect(await page.evaluate(() => Reflect.get(window, '__xss'))).toBeUndefined()
    await expect(page.locator('.content script, .content img, .content iframe, .content svg, .content style')).toHaveCount(0)
    await expect(page.locator('.content a[href^="javascript"], .content a[href^="data"]')).toHaveCount(0)
    await expect(page.getByRole('link', { name: 'ok link' })).toHaveAttribute('rel', 'noopener noreferrer nofollow')
    expect(warnings).toEqual([])
  })
})
