import { describe, expect, it } from 'vitest'
import type { Story } from '#shared/types/hn'
import { storyBylineLink, storyTitleLink } from '../../app/utils/story-link'

const story = (overrides: Partial<Story>): Story => ({
  id: 1, title: 't', points: 0, user: 'pg', timeAgo: '', commentsCount: 0, url: 'item?id=1', domain: null, ...overrides,
})

describe('storyTitleLink (REQ-003)', () => {
  it('domain이 있으면 원문 URL을 외부 링크로 연다 (AC-003-1)', () => {
    expect(storyTitleLink(story({ domain: 'example.com', url: 'https://example.com/a' })))
      .toEqual({ kind: 'external', href: 'https://example.com/a' })
  })

  it('domain이 없으면 type과 관계없이 내부 상세로 이동한다 (AC-003-2)', () => {
    expect(storyTitleLink(story({ id: 42, domain: null, url: 'item?id=42' })))
      .toEqual({ kind: 'internal', to: '/item/42' })
  })

  it.each(['javascript:alert(1)', 'data:text/html,x', '//example.com'])(
    'http(s)가 아닌 URL(%s)은 링크로 만들지 않는다',
    (url) => {
      expect(storyTitleLink(story({ domain: 'example.com', url }))).toEqual({ kind: 'none' })
    },
  )
})

describe('storyBylineLink (REQ-003)', () => {
  it('작성자가 있으면 사용자 화면으로 이동한다 (AC-003-3)', () => {
    expect(storyBylineLink(story({ user: 'pg' }))).toEqual({ kind: 'internal', to: '/user/pg' })
  })

  it('작성자가 없으면 도메인을 원문 링크로 표시한다 (AC-003-4)', () => {
    expect(storyBylineLink(story({ user: null, domain: 'up.codes', url: 'https://up.codes/careers' })))
      .toEqual({ kind: 'external', href: 'https://up.codes/careers' })
  })
})
