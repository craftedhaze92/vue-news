import type { Story } from '#shared/types/hn'

/** 카테고리별 첫 페이지 목록 (REQ-001) */
export default defineEventHandler(async (event): Promise<Story[]> => {
  const category = getRouterParam(event, 'category')
  if (!isCategory(category)) throw createHnError('not_found')

  return parseStoryList(await fetchHn(event, `${category}/1`))
})
