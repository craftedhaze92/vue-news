import { readdirSync, readFileSync } from 'node:fs'
import sanitizeHtml from 'sanitize-html'
import { describe, expect, it } from 'vitest'
import { sanitizeContent } from '../../server/utils/sanitize'

const read = (path: string): unknown =>
  JSON.parse(readFileSync(new URL(`../fixtures/${path}`, import.meta.url), 'utf8'))

function contentOf(raw: unknown): string {
  if (typeof raw !== 'object' || raw === null || !('content' in raw) || typeof raw.content !== 'string') {
    throw new Error('fixture has no content')
  }
  return raw.content
}

const malicious = sanitizeContent(contentOf(read('synthetic/item-malicious.json')))

describe('sanitizeContent: 악성 입력 (AC-010-1, AC-010-2)', () => {
  it.each(['<script', '<img', '<iframe', '<style', '<svg'])('%s 태그를 제거한다', (tag) => {
    expect(malicious.toLowerCase()).not.toContain(tag)
  })

  it('script, style 태그 안의 내용도 제거한다', () => {
    expect(malicious).not.toContain('window.__xss=\'script\'')
    expect(malicious).not.toContain('display:none')
  })

  it('이벤트 핸들러 속성을 제거한다', () => {
    expect(malicious).not.toMatch(/\son[a-z]+=/i)
  })

  it.each(['javascript:', 'JaVaScRiPt:', 'data:', '//evil.example'])('%s 링크의 href를 제거한다', (scheme) => {
    expect(malicious).not.toContain(`href="${scheme}`)
  })
})

describe('sanitizeContent: 정상 서식 유지 (AC-010-3, AC-010-4)', () => {
  it('http(s) 링크는 유지하고 rel, target을 원본과 관계없이 고정 값으로 덮어쓴다', () => {
    expect(malicious).toContain(
      '<a href="https://example.com/ok" rel="noopener noreferrer nofollow" target="_blank">ok link</a>',
    )
  })

  it('p, i, pre, code와 HTML 엔티티를 유지한다', () => {
    expect(malicious).toContain('<i>italic</i>')
    expect(malicious).toContain('<pre><code>if (a &lt; b) return</code></pre>')
  })

  // 실제 응답의 서식이 깨지지 않는지 확인합니다 (R-8).
  const realItems = readdirSync(new URL('../fixtures/hn/item/', import.meta.url))
  const textOnly = (html: string) => sanitizeHtml(html, { allowedTags: [], allowedAttributes: {} })
  // 여는 태그만 비교합니다. HN 본문은 `<p>`를 닫지 않고 쓰는데, sanitize-html은 파싱 후 `</p>`를 보완합니다.
  // 브라우저도 원본을 같은 구조로 해석하므로 렌더링 결과는 같습니다.
  const tagSequence = (html: string) => (html.match(/<(p|a|i|pre|code)\b/g) ?? []).join(',')

  it.each(realItems)('실제 게시글 %s: 텍스트와 허용 태그 구성이 원본과 같다', (file) => {
    const original = contentOf(read(`hn/item/${file}`))
    const sanitized = sanitizeContent(original)

    expect(textOnly(sanitized)).toBe(textOnly(original))
    expect(tagSequence(sanitized)).toBe(tagSequence(original))
  })
})
