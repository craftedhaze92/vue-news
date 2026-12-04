import { describe, expect, it } from 'vitest'
import { MAX_PAGES, PAGE_SIZE, isPageParam, mergePages, nextPageParam } from '../../shared/utils/pagination'

const page = (count: number) => Array.from({ length: count }, (_, i) => ({ id: i }))

describe('nextPageParam (REQ-013, U-11)', () => {
  it('30건이 꽉 찬 페이지 다음에는 다음 페이지가 있다', () => {
    expect(nextPageParam(page(PAGE_SIZE), 1)).toBe(2)
  })

  it('30건 미만이면 마지막 페이지다 (Ask 2페이지 5건)', () => {
    expect(nextPageParam(page(5), 2)).toBeUndefined()
  })

  it('범위 밖 페이지의 빈 배열이면 마지막이다', () => {
    expect(nextPageParam([], 2)).toBeUndefined()
  })

  it('최대 페이지(10)에 도달하면 30건이어도 마지막이다 (News, G-4)', () => {
    expect(nextPageParam(page(PAGE_SIZE), MAX_PAGES)).toBeUndefined()
  })
})

describe('isPageParam', () => {
  it.each([1, 5, 10])('%d은 허용한다', (value) => {
    expect(isPageParam(value)).toBe(true)
  })

  it.each([0, 11, 1.5, Number.NaN, '2'])('%s는 허용하지 않는다', (value) => {
    expect(isPageParam(value)).toBe(false)
  })
})

describe('mergePages (AC-013-5)', () => {
  it('페이지 순서대로 이어 붙이고, 중복 게시글은 처음 나온 것만 남긴다', () => {
    const merged = mergePages([
      [{ id: 1, v: 'a' }, { id: 2, v: 'a' }],
      [{ id: 2, v: 'b' }, { id: 3, v: 'b' }],
    ])

    expect(merged).toEqual([{ id: 1, v: 'a' }, { id: 2, v: 'a' }, { id: 3, v: 'b' }])
  })
})
