import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { fixtureTitles, setScenario, trackApiUrls, waitForHydration } from './helpers'

const NEWS_PAGE1_FIRST = fixtureTitles('news')[0] ?? ''
const ASK_FIRST = fixtureTitles('ask')[0] ?? ''
const stories = (page: Page) => page.locator('.story')
const footer = (page: Page) => page.locator('.footer')

/** 목록 끝으로 스크롤합니다. 화면 끝 감지(IntersectionObserver)가 다음 페이지 요청을 시작합니다. */
async function scrollToEnd(page: Page) {
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
}

/** 원하는 건수가 될 때까지 끝으로 스크롤하며 다음 페이지를 불러옵니다. */
async function loadUntil(page: Page, count: number) {
  for (let loaded = await stories(page).count(); loaded < count; loaded = await stories(page).count()) {
    await scrollToEnd(page)
    await expect(stories(page)).not.toHaveCount(loaded)
  }
}

test.describe('REQ-013 목록 무한 스크롤', () => {
  test('AC-013-1 목록 끝까지 스크롤하면 다음 페이지를 이어 붙인다', async ({ page }) => {
    const urls = trackApiUrls(page)
    await page.goto('/news')
    await expect(stories(page)).toHaveCount(30)

    await scrollToEnd(page)

    await expect(stories(page)).toHaveCount(60)
    await expect(page.locator('.story .title').first()).toHaveText(NEWS_PAGE1_FIRST)
    await expect(page.locator('.story .title').nth(30)).toHaveText(fixtureTitles('news', 2)[0] ?? '')
    // 순번은 이어 붙인 페이지에서도 이어집니다 (AC-001-4).
    await expect(page.locator('.story .rank').nth(30)).toHaveText('31')
    await expect(page.locator('.story .rank').last()).toHaveText('60')
    expect(urls).toEqual(['/api/stories/news?page=2'])
  })

  // 페이지가 추가된 직후(다음 화면 갱신 전)에 곧바로 끝까지 스크롤하는 상황을 확정적으로 만듭니다.
  // 이때 IntersectionObserver는 감시 요소가 화면 밖으로 밀려난 순간을 관찰하지 못해 알림을 보내지 않습니다.
  // 보정이 없으면 "보임" 값이 고정되어 자동 로딩이 멈춥니다 (개발 로그 사례 20).
  // 감시 요소가 rootMargin 경계에 정확히 닿은 위치에서 멈추는 상황입니다. IntersectionObserver는 경계에 닿으면 교차로 보는데,
  // 실제 위치 판정이 경계를 제외하면 두 판정이 엇갈려 감시 재등록이 매 프레임 반복되고 다음 페이지도 불러오지 못했습니다 (M-1).
  test('AC-013-1 목록 끝 감시 요소가 경계에 정확히 닿아도 다음 페이지를 불러오고 감시를 반복 등록하지 않는다', async ({ page }) => {
    await page.addInitScript(() => {
      const counter = { sentinelObserves: 0 }
      Object.defineProperty(window, '__counter', { value: counter })
      const original = IntersectionObserver.prototype.observe
      IntersectionObserver.prototype.observe = function (target: Element) {
        // NuxtLink도 prefetch를 위해 IntersectionObserver를 쓰므로 감시 요소만 셉니다.
        if (target.classList.contains('sentinel')) counter.sentinelObserves++
        return original.call(this, target)
      }
    })
    await page.goto('/news')
    await expect(stories(page)).toHaveCount(30)
    const before = await page.evaluate(() => Reflect.get(Reflect.get(window, '__counter'), 'sentinelObserves'))

    const rectTop = await page.locator('.sentinel').evaluate((sentinel) => {
      const absoluteTop = sentinel.getBoundingClientRect().top + window.scrollY
      window.scrollTo(0, absoluteTop - window.innerHeight - 200)
      return sentinel.getBoundingClientRect().top - window.innerHeight
    })
    expect(rectTop).toBe(200)

    await expect(stories(page)).toHaveCount(60)
    await page.waitForTimeout(1000)
    const after = await page.evaluate(() => Reflect.get(Reflect.get(window, '__counter'), 'sentinelObserves'))
    expect(after - before).toBeLessThanOrEqual(3)
  })

  test('AC-013-1 페이지가 추가된 직후 곧바로 끝까지 스크롤해도 다음 페이지를 이어서 불러온다', async ({ page }) => {
    await page.addInitScript(() => {
      // 첫 페이지가 추가된 직후 한 번만 곧바로 끝까지 스크롤합니다.
      let lastCount = 0
      let scrolled = false
      new MutationObserver(() => {
        const count = document.querySelectorAll('.story').length
        if (!scrolled && lastCount > 0 && count > lastCount) {
          scrolled = true
          window.scrollTo(0, document.documentElement.scrollHeight)
        }
        lastCount = count
      }).observe(document, { childList: true, subtree: true })
    })
    await page.goto('/news')
    await expect(stories(page)).toHaveCount(30)

    await scrollToEnd(page)

    // 2페이지 추가 직후의 스크롤로 3페이지까지 불러오고, 그 뒤에는 끝이 화면 밖이므로 멈춥니다.
    await expect(stories(page)).toHaveCount(90)
    await page.waitForTimeout(1000)
    await expect(stories(page)).toHaveCount(90)
  })

  test('AC-013-2 다음 페이지를 기다리는 동안 기존 목록을 유지하고 목록 끝에만 로딩을 표시한다', async ({ page, context }) => {
    await setScenario(context, 'news/2=delay:1500')
    await page.goto('/news')

    await scrollToEnd(page)

    await expect(footer(page).getByRole('status')).toHaveText('다음 게시글을 불러오는 중입니다.')
    await expect(stories(page)).toHaveCount(30)
    await expect(page.getByRole('status')).toHaveCount(1)
    await expect(stories(page)).toHaveCount(60)
    await expect(footer(page).getByRole('status')).toHaveCount(0)
  })

  test('AC-013-3 마지막 페이지 이후에는 안내를 표시하고 더 요청하지 않는다', async ({ page }) => {
    const urls = trackApiUrls(page)
    await page.goto('/ask')

    await scrollToEnd(page)
    await expect(stories(page)).toHaveCount(35)
    await expect(footer(page)).toHaveText('마지막 게시글입니다.')

    await scrollToEnd(page)
    await page.waitForTimeout(1000)
    expect(urls).toEqual(['/api/stories/ask?page=2'])
    await expect(page.getByRole('button', { name: '더 보기' })).toHaveCount(0)
  })

  test('AC-013-4 다음 페이지가 실패하면 목록을 유지하고, 자동으로 반복 요청하지 않으며, 재시도로 복구한다', async ({ page, context }) => {
    await setScenario(context, 'news/2=500')
    const urls = trackApiUrls(page)
    await page.goto('/news')

    await scrollToEnd(page)

    await expect(footer(page).getByRole('alert')).toContainText('다음 게시글을 불러오지 못했습니다.')
    await expect(stories(page)).toHaveCount(30)
    // 목록 상단의 갱신 실패 안내(D-8)와 섞이지 않습니다.
    await expect(page.getByRole('alert')).toHaveCount(1)
    // 자동 재시도 1회(D-6) 이후에는 목록 끝이 계속 보여도 더 요청하지 않습니다.
    await scrollToEnd(page)
    await page.waitForTimeout(2500)
    expect(urls).toEqual(['/api/stories/news?page=2', '/api/stories/news?page=2'])

    await context.clearCookies()
    await page.getByRole('button', { name: '다음 게시글 다시 불러오기' }).click()
    await expect(stories(page)).toHaveCount(60)
  })

  test('AC-013-5 페이지 사이에 같은 게시글이 있으면 한 번만 표시한다', async ({ page, context }) => {
    await setScenario(context, 'news/2=synthetic:news-page-dup')
    await page.goto('/news')

    await scrollToEnd(page)

    // 2페이지 5건 중 2건은 1페이지와 중복이므로 3건만 추가됩니다.
    await expect(stories(page)).toHaveCount(33)
    const ids = await stories(page).evaluateAll(els => els.map(el => el.getAttribute('data-story-id')))
    expect(new Set(ids).size).toBe(ids.length)
    // 중복을 제거한 뒤의 순서로 번호를 매기므로 건너뛰는 번호가 없습니다 (AC-001-4).
    expect(await page.locator('.story .rank').allInnerTexts()).toEqual(Array.from({ length: 33 }, (_, i) => String(i + 1)))
    await expect(footer(page)).toHaveText('마지막 게시글입니다.')
  })

  test('AC-013-6 여러 페이지를 불러온 뒤 상세에 다녀와도 페이지, 위치, 포커스가 유지되고 다시 요청하지 않는다', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 600 })
    const urls = trackApiUrls(page)
    await page.goto('/news')
    await loadUntil(page, 120)

    const target = page.getByRole('link', { name: 'Ask HN: What in the world is taking Ubuntu so long?' })
    await target.scrollIntoViewIfNeeded()
    const before = await page.evaluate(() => window.scrollY)
    await target.click()
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Ubuntu')
    const listRequests = urls.filter(u => u.startsWith('/api/stories/')).length

    await page.goBack()

    await expect(stories(page)).toHaveCount(120)
    await expect(target).toBeFocused()
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(before)
    expect(urls.filter(u => u.startsWith('/api/stories/')).length).toBe(listRequests)
  })

  test('AC-013-7 다음 페이지를 기다리는 중 카테고리를 바꿔도 이전 카테고리 응답이 섞이지 않는다', async ({ page, context }) => {
    await setScenario(context, 'news/2=delay:2000')
    await page.goto('/news')
    await scrollToEnd(page)
    await expect(footer(page).getByRole('status')).toBeVisible()

    await page.getByRole('link', { name: 'Ask', exact: true }).click()
    await page.waitForTimeout(2500)

    await expect(page.locator('.story .title').first()).toHaveText(ASK_FIRST)
    await expect(stories(page)).toHaveCount(30)
    await expect(page.getByText(NEWS_PAGE1_FIRST)).toHaveCount(0)
  })

  test('AC-013-8 자동 로딩이 동작하지 않아도 키보드로 "더 보기"에 이동해 다음 페이지를 불러온다', async ({ page }) => {
    // 화면 끝 감지가 없는 환경을 가정합니다. 버튼만으로 다음 페이지를 불러올 수 있어야 합니다.
    await page.addInitScript(() => {
      class NoopObserver {
        observe() {}
        unobserve() {}
        disconnect() {}
        takeRecords() { return [] }
      }
      Object.defineProperty(window, 'IntersectionObserver', { value: NoopObserver })
    })
    await page.goto('/news')
    await waitForHydration(page)

    await page.locator('.story').last().locator('.meta a').focus()
    await page.keyboard.press('Tab')
    const more = page.getByRole('button', { name: '더 보기' })
    await expect(more).toBeFocused()
    await page.keyboard.press('Enter')

    await expect(stories(page)).toHaveCount(60)
  })

  test('AC-013-9 요청 중 목록 끝 감지가 반복되어도 같은 페이지는 한 번만 요청한다', async ({ page, context }) => {
    await setScenario(context, 'news/2=delay:2000')
    const urls = trackApiUrls(page)
    await page.goto('/news')

    for (let i = 0; i < 5; i++) {
      await scrollToEnd(page)
      await page.waitForTimeout(100)
      await page.evaluate(() => window.scrollTo(0, 0))
      await page.waitForTimeout(100)
    }
    await scrollToEnd(page)

    await expect(stories(page)).toHaveCount(60)
    expect(urls.filter(u => u === '/api/stories/news?page=2')).toHaveLength(1)
  })
})
