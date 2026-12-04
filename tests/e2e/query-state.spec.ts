import { expect, test } from '@playwright/test'
import { fixtureTitles, readFixture, setScenario, trackApiCalls } from './helpers'

const NEWS_FIRST = fixtureTitles('news')[0] ?? ''
const ASK_FIRST = fixtureTitles('ask')[0] ?? ''

test.describe('REQ-006 로딩 상태', () => {
  test('AC-006-1, AC-006-3, AC-006-4 카테고리를 고르면 즉시 전환하고 상태 영역에 로딩을 표시한다', async ({ page, context }) => {
    await setScenario(context, 'ask=delay:1500')
    await page.goto('/news')

    await page.getByRole('link', { name: 'Ask', exact: true }).click()

    await expect(page).toHaveURL(/\/ask$/)
    await expect(page.getByRole('link', { name: 'Ask', exact: true })).toHaveAttribute('aria-current', 'page')
    const status = page.getByRole('status')
    await expect(status).toHaveText('불러오는 중입니다.')
    await expect(status).toHaveAttribute('aria-live', 'polite')
    await expect(page.locator('.story .title').first()).toHaveText(ASK_FIRST)
    await expect(status).toHaveCount(0)
  })
})

test.describe('REQ-006 로딩 상태 종료', () => {
  test('AC-006-2 성공, 실패, 빈 결과, 취소 모든 경우에 로딩 표시가 사라진다', async ({ page, context }) => {
    const loading = page.getByRole('status')
    await page.goto('/news')

    // 빈 결과
    await setScenario(context, 'ask=delay:500+empty')
    await page.getByRole('link', { name: 'Ask', exact: true }).click()
    await expect(loading).toBeVisible()
    await expect(page.getByText('표시할 게시글이 없습니다.')).toBeVisible()
    await expect(loading).toHaveCount(0)

    // 실패
    await setScenario(context, 'jobs=delay:500+500')
    await page.getByRole('link', { name: 'Jobs', exact: true }).click()
    await expect(loading).toBeVisible()
    await expect(page.getByRole('alert')).toBeVisible({ timeout: 10_000 })
    await expect(loading).toHaveCount(0)

    // 취소(응답 전에 다른 카테고리로 이동) 후 성공
    await context.clearCookies()
    await page.goto('/news')
    await setScenario(context, 'ask=delay:2000')
    await page.getByRole('link', { name: 'Ask', exact: true }).click()
    await expect(loading).toBeVisible()
    await page.getByRole('link', { name: 'News', exact: true }).click()
    await expect(page.locator('.story .title').first()).toHaveText(NEWS_FIRST)
    await page.waitForTimeout(2500)
    await expect(loading).toHaveCount(0)
  })
})

test.describe('REQ-007 오류 안내 및 재시도', () => {
  test('AC-007-1, AC-002-4 Ask 요청이 실패하면 News 목록 대신 오류 안내와 재시도를 표시한다 (B-02)', async ({ page, context }) => {
    await setScenario(context, 'ask=500')
    await page.goto('/news')

    await page.getByRole('link', { name: 'Ask', exact: true }).click()

    await expect(page.getByRole('alert')).toContainText('내용을 불러오지 못했습니다')
    await expect(page.getByRole('button', { name: '다시 시도' })).toBeEnabled()
    await expect(page.getByText(NEWS_FIRST)).toHaveCount(0)
    await expect(page.getByRole('status')).toHaveCount(0)
  })

  test('AC-007-2, AC-007-4 재시도가 실패하면 다시 재시도할 수 있고, 성공하면 목록을 표시한다', async ({ page, context }) => {
    await setScenario(context, 'news=500')
    await page.goto('/news')
    const retry = page.getByRole('button', { name: '다시 시도' })

    await retry.click()
    await expect(retry).toBeEnabled({ timeout: 10_000 })
    await expect(page.getByRole('alert')).toContainText('내용을 불러오지 못했습니다')

    await context.clearCookies()
    await retry.click()
    await expect(page.locator('.story .title').first()).toHaveText(NEWS_FIRST)
  })

  test('AC-007-3 재시도 중 버튼을 연속으로 눌러도 실제 요청은 1회만 발생한다', async ({ page, context }) => {
    await setScenario(context, 'news=500')
    await page.goto('/news')
    await setScenario(context, 'news=delay:2000')
    const calls = trackApiCalls(page)

    // 화면이 다시 그려지기 전(버튼 비활성화 전)에 5번 클릭합니다.
    await page.getByRole('button', { name: '다시 시도' }).evaluate((button: HTMLButtonElement) => {
      for (let i = 0; i < 5; i++) button.click()
    })
    // 데이터가 없는 상태의 재시도는 쿼리가 pending이 되므로, 버튼 대신 로딩 표시로 바뀝니다.
    await expect(page.getByRole('status')).toBeVisible()
    await expect(page.getByRole('button', { name: '다시 시도' })).toHaveCount(0)

    await expect(page.locator('.story .title').first()).toHaveText(NEWS_FIRST)
    expect(calls).toEqual(['/api/stories/news'])
  })

  // TanStack Query의 refetch()는 기본값(cancelRefetch: true)에서 데이터가 있으면 진행 중인 요청을 취소하고 새로 요청합니다.
  // 그래서 캐시가 있는 상태(D-8 안내)의 재시도는 cancelRefetch: false로 진행 중인 요청에 합류해야 합니다.
  test('AC-007-3 캐시가 있는 상태에서도 재시도를 연속으로 눌러 실제 요청은 1회만 발생한다', async ({ page, context }) => {
    await page.clock.install()
    await page.goto('/news')
    await page.getByRole('link', { name: 'Ask', exact: true }).click()
    await expect(page.locator('.story .title').first()).toHaveText(ASK_FIRST)
    await page.clock.fastForward(61_000)
    await setScenario(context, 'news=500')
    await page.getByRole('link', { name: 'News', exact: true }).click()
    await page.clock.runFor(3000)
    await expect(page.getByRole('alert')).toContainText('최신 정보를 불러오지 못했습니다')

    await setScenario(context, 'news=delay:2000')
    const calls = trackApiCalls(page)
    await page.getByRole('button', { name: '다시 시도' }).evaluate((button: HTMLButtonElement) => {
      for (let i = 0; i < 5; i++) button.click()
    })
    await expect(page.getByRole('button', { name: '다시 불러오는 중' })).toBeDisabled()

    await expect(page.getByRole('alert')).toHaveCount(0)
    expect(calls).toEqual(['/api/stories/news'])
  })

  test('AC-007-6 일시적 오류는 자동으로 1회만 재시도하고, 리소스 없음은 재시도하지 않는다', async ({ page, context }) => {
    await setScenario(context, 'ask=500')
    const calls = trackApiCalls(page)
    await page.goto('/news')

    await page.getByRole('link', { name: 'Ask', exact: true }).click()
    await expect(page.getByRole('alert')).toBeVisible()
    await page.waitForTimeout(3000)
    expect(calls).toEqual(['/api/stories/ask', '/api/stories/ask'])

    calls.length = 0
    await page.evaluate(() => {
      history.pushState({}, '', '/item/99999999999')
      dispatchEvent(new PopStateEvent('popstate'))
    })
    await expect(page.getByRole('alert')).toContainText('게시글을 찾을 수 없습니다')
    await page.waitForTimeout(2000)
    expect(calls).toEqual(['/api/items/99999999999'])
  })

  test('AC-007-7 상세 화면 요청 실패도 오류 안내와 재시도를 표시한다', async ({ page, context }) => {
    await setScenario(context, 'item=500')
    await page.goto('/ask')

    await page.getByRole('link', { name: ASK_FIRST }).click()

    await expect(page.getByRole('alert')).toContainText('내용을 불러오지 못했습니다')
    await context.clearCookies()
    await page.getByRole('button', { name: '다시 시도' }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(ASK_FIRST)
  })

  test('AC-007-8 키보드(Tab, Enter)로 재시도할 수 있다', async ({ page, context }) => {
    await setScenario(context, 'news=500')
    await page.goto('/news')
    await context.clearCookies()

    const retry = page.getByRole('button', { name: '다시 시도' })
    for (let i = 0; i < 10 && !(await retry.evaluate(el => el === document.activeElement)); i++) {
      await page.keyboard.press('Tab')
    }
    await expect(retry).toBeFocused()
    await page.keyboard.press('Enter')

    await expect(page.locator('.story .title').first()).toHaveText(NEWS_FIRST)
  })

  test('AC-007-10 캐시된 상세가 리소스 없음으로 바뀌면 내용을 유지하고 재시도 없이 안내한다 (M-5)', async ({ page, context }) => {
    await page.clock.install()
    await page.goto('/ask')
    const target = page.getByRole('link', { name: ASK_FIRST })
    await target.click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(ASK_FIRST)
    await page.goBack()
    await expect(page.locator('.story .title').first()).toHaveText(ASK_FIRST)

    // 캐시 유효 시간(60초)이 지난 뒤 게시글이 없어진 상황입니다.
    await page.clock.fastForward(61_000)
    await setScenario(context, 'item=null')
    await page.getByRole('link', { name: ASK_FIRST }).click()

    await expect(page.getByRole('alert')).toContainText('더 이상 존재하지 않을 수 있습니다')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(ASK_FIRST)
    await expect(page.getByRole('button', { name: '다시 시도' })).toHaveCount(0)
  })

  test('AC-007-5 캐시가 있는 상태에서 갱신이 실패하면 목록을 유지하고 비차단 안내를 표시한다 (D-8)', async ({ page, context }) => {
    await page.clock.install()
    await page.goto('/news')
    await page.getByRole('link', { name: 'Ask', exact: true }).click()
    await expect(page.locator('.story .title').first()).toHaveText(ASK_FIRST)

    // 목록 캐시 유효 시간(60초)을 넘긴 뒤, 갱신 요청이 실패하도록 설정하고 News로 돌아갑니다.
    await page.clock.fastForward(61_000)
    await setScenario(context, 'news=500')
    await page.getByRole('link', { name: 'News', exact: true }).click()
    await expect(page.locator('.story .title').first()).toHaveText(NEWS_FIRST)
    await page.clock.runFor(3000) // 자동 재시도(1초 지연)까지 진행

    await expect(page.getByRole('alert')).toContainText('최신 정보를 불러오지 못했습니다')
    await expect(page.locator('.story')).toHaveCount(30)

    await context.clearCookies()
    await page.getByRole('button', { name: '다시 시도' }).click()
    await expect(page.getByRole('alert')).toHaveCount(0)
    await expect(page.locator('.story')).toHaveCount(30)
  })
})

test.describe('REQ-008 빈 데이터', () => {
  test('AC-008-1 빈 목록은 오류와 구분되는 안내를 표시한다', async ({ page, context }) => {
    await setScenario(context, 'ask=empty')
    await page.goto('/ask')

    await expect(page.getByText('표시할 게시글이 없습니다.')).toBeVisible()
    await expect(page.getByRole('alert')).toHaveCount(0)
    expect(readFixture('ask/1.json')).not.toEqual([])
  })
})
