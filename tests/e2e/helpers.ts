import { readFileSync } from 'node:fs'
import type { BrowserContext, Page } from '@playwright/test'

const BASE_URL = 'http://localhost:3100'

/** fixture 모드의 실패/지연 주입 규칙을 설정합니다. 형식은 server/utils/fixture-scenario.ts 참고 */
export async function setScenario(context: BrowserContext, value: string): Promise<void> {
  await context.addCookies([{ name: 'hn-scenario', value, url: BASE_URL }])
}

/** 브라우저가 보낸 BFF 요청 경로를 순서대로 기록합니다. SSR 내부 요청은 포함되지 않습니다. */
export function trackApiCalls(page: Page): string[] {
  const calls: string[] = []
  page.on('request', (request) => {
    const { pathname } = new URL(request.url())
    if (pathname.startsWith('/api/')) calls.push(pathname)
  })
  return calls
}

/** 브라우저가 보낸 BFF 요청을 쿼리 문자열까지 기록합니다. 예) `/api/stories/news?page=2` */
export function trackApiUrls(page: Page): string[] {
  const urls: string[] = []
  page.on('request', (request) => {
    const { pathname, search } = new URL(request.url())
    if (pathname.startsWith('/api/')) urls.push(pathname + search)
  })
  return urls
}

/** 수집한 실제 HNPWA 응답을 읽습니다. */
export function readFixture(path: string): unknown {
  return JSON.parse(readFileSync(new URL(`../fixtures/hn/${path}`, import.meta.url), 'utf8'))
}

export interface FixtureStory {
  id: number
  title: string
  user: string | null
}

/** fixture 항목이 테스트가 사용하는 필드를 갖췄는지 확인합니다. 외부 데이터는 타입 가드로 좁힙니다 (CLAUDE.md, M-7). */
function isFixtureStory(value: unknown): value is FixtureStory {
  if (typeof value !== 'object' || value === null) return false
  if (!('id' in value) || typeof value.id !== 'number') return false
  if (!('title' in value) || typeof value.title !== 'string') return false
  return !('user' in value) || value.user === null || typeof value.user === 'string'
}

/** fixture 목록 항목입니다. 형식이 다르면 테스트 데이터 문제로 보고 즉시 실패합니다. */
export function fixtureStories(category: string, page = 1): FixtureStory[] {
  const raw = readFixture(`${category}/${page}.json`)
  if (!Array.isArray(raw)) throw new Error(`fixture ${category}/${page} is not an array`)
  return raw.map((item: unknown, index) => {
    if (!isFixtureStory(item)) throw new Error(`fixture ${category}/${page}[${index}] has an unexpected shape`)
    return item
  })
}

/** fixture 목록의 제목 순서입니다. */
export function fixtureTitles(category: string, page = 1): string[] {
  return fixtureStories(category, page).map(story => story.title.trim())
}

/**
 * Nuxt 하이드레이션이 끝날 때까지 기다립니다.
 * SSR로 이미 보이는 버튼은 하이드레이션 전에는 클릭 핸들러가 없어 눌러도 아무 일도 일어나지 않습니다.
 * `goto`는 load 이벤트까지만 기다리므로, SSR 화면을 곧바로 조작하는 테스트는 이 함수를 먼저 호출합니다 (AC-013-8, AC-009-4).
 */
export async function waitForHydration(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const useNuxtApp: unknown = Reflect.get(window, 'useNuxtApp')
    if (typeof useNuxtApp !== 'function') return false
    const nuxtApp: unknown = useNuxtApp()
    return typeof nuxtApp === 'object' && nuxtApp !== null && 'isHydrating' in nuxtApp && nuxtApp.isHydrating === false
  })
}
