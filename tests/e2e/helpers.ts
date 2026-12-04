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

/** fixture 목록의 제목 순서입니다. */
export function fixtureTitles(category: string, page = 1): string[] {
  const raw = readFixture(`${category}/${page}.json`)
  if (!Array.isArray(raw)) throw new Error(`fixture ${category} is not an array`)
  return raw.map((item: { title: string }) => item.title.trim())
}
