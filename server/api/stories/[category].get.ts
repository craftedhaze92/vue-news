import type { Story } from "#shared/types/hn";

/**
 * 카테고리별 목록 (REQ-001, REQ-013).
 * `?page=n`으로 페이지를 지정합니다. 없으면 1페이지입니다.
 * 범위를 벗어난 페이지 번호는 외부 API를 호출하지 않고 not_found로 응답합니다.
 */
export default defineEventHandler(async (event): Promise<Story[]> => {
  const category = getRouterParam(event, "category");
  if (!isCategory(category)) throw createHnError("not_found");

  const rawPage = getQuery(event).page;
  const page = rawPage === undefined ? 1 : Number(rawPage);
  if (!isPageParam(page)) throw createHnError("not_found");

  return parseStoryList(await fetchHn(event, `${category}/${page}`));
});
