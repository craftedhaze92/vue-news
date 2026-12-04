import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parseStoryList } from '../../server/utils/normalize'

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

  it('Jobs 항목의 points null은 0, user null은 null로 변환한다 (AC-008-2)', () => {
    const [job] = parseStoryList(fixture('jobs/1.json'))

    expect(job?.points).toBe(0)
    expect(job?.user).toBeNull()
  })

  it('표시용 필드가 없어도 기본값으로 채운다 (AC-008-3, AC-008-4)', () => {
    const [story] = parseStoryList([{ id: 1 }])

    expect(story).toEqual({
      id: 1, title: '', points: 0, user: null, timeAgo: '', commentsCount: 0, url: '', domain: null,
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
