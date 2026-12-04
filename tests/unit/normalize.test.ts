import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parseItem, parseStoryList, parseUser } from '../../server/utils/normalize'

const fixture = (path: string): unknown =>
  JSON.parse(readFileSync(new URL(`../fixtures/hn/${path}`, import.meta.url), 'utf8'))

function kindOf(fn: () => unknown): unknown {
  try {
    fn()
  }
  catch (error) {
    return error instanceof Error && 'data' in error ? error.data : error
  }
  return 'no error'
}

describe('parseStoryList', () => {
  it('실제 HNPWA 목록 응답을 내부 타입으로 변환한다 (REQ-001)', () => {
    const stories = parseStoryList(fixture('news/1.json'))

    expect(stories).toHaveLength(30)
    expect(stories[0]).toEqual({
      id: 50405678,
      title: 'They don\'t make \'em like that any more: Borland Turbo Pascal 7',
      points: 66,
      user: 'andsoitis',
      timeAgo: '2 hours ago',
      commentsCount: 44,
      url: 'https://kevinboone.me/tpwin.html',
      domain: 'kevinboone.me',
    })
  })

  it('Jobs 항목의 points null과 user null은 null로 유지한다 (AC-008-2)', () => {
    const [job] = parseStoryList(fixture('jobs/1.json'))

    expect(job?.points).toBeNull()
    expect(job?.user).toBeNull()
  })

  it('실제 0점은 null과 구분해 0으로 유지한다 (AC-008-2)', () => {
    expect(parseStoryList([{ id: 1, points: 0 }])[0]?.points).toBe(0)
  })

  it('표시용 필드가 없어도 기본값으로 채운다 (AC-008-3, AC-008-4)', () => {
    const [story] = parseStoryList([{ id: 1 }])

    expect(story).toEqual({
      id: 1, title: '', points: null, user: null, timeAgo: '', commentsCount: 0, url: '', domain: null,
    })
  })

  it('빈 배열은 정상 응답으로 처리한다 (AC-008-1)', () => {
    expect(parseStoryList([])).toEqual([])
  })

  it.each([
    ['HNPWA가 잘못된 경로에 반환하는 HTML 문구', 'Cannot read property \'apply\' of undefined'],
    ['null 본문', null],
    ['배열이 아닌 객체', { id: 1 }],
    ['id가 없는 항목', [{ title: 'no id' }]],
  ])('%s는 invalid_response 오류로 처리한다 (NFR-002)', (_label, raw) => {
    expect(kindOf(() => parseStoryList(raw))).toEqual({ kind: 'invalid_response' })
  })
})

describe('parseItem', () => {
  it('텍스트형 게시글: 원문 URL은 null이고 본문은 sanitize된 HTML이다 (AC-004-1, AC-004-5)', () => {
    const item = parseItem(fixture('item/50405250.json'))

    expect(item.id).toBe(50405250)
    expect(item.externalUrl).toBeNull()
    expect(item.contentHtml.startsWith('<p>')).toBe(true)
    expect(item).not.toHaveProperty('comments')
  })

  it('외부 링크형 게시글: http(s) 원문 URL을 제공한다 (AC-004-5)', () => {
    expect(parseItem(fixture('item/50405678.json')).externalUrl).toBe('https://kevinboone.me/tpwin.html')
  })

  it('외부 링크형이라도 http(s)가 아니면 원문 URL을 제공하지 않는다', () => {
    expect(parseItem({ id: 1, domain: 'x.com', url: 'javascript:alert(1)' }).externalUrl).toBeNull()
  })

  it('본문이 없으면 빈 문자열이다 (AC-004-4)', () => {
    expect(parseItem({ id: 1 }).contentHtml).toBe('')
  })

  it('HNPWA의 null 응답은 not_found로 처리한다 (AC-009-4)', () => {
    expect(kindOf(() => parseItem(null))).toEqual({ kind: 'not_found' })
  })

  it('형식이 다르면 invalid_response로 처리한다 (NFR-002)', () => {
    expect(kindOf(() => parseItem('Cannot read property \'apply\' of undefined'))).toEqual({ kind: 'invalid_response' })
  })
})

describe('parseUser', () => {
  it('실제 사용자 응답을 변환한다 (AC-005-1)', () => {
    expect(parseUser(fixture('user/mtlynch.json'))).toEqual({ id: 'mtlynch', created: '9 years ago', karma: 15122 })
  })

  it('HNPWA의 null 응답은 not_found로 처리한다 (AC-009-5)', () => {
    expect(kindOf(() => parseUser(null))).toEqual({ kind: 'not_found' })
  })
})
