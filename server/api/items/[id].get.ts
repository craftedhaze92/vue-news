import type { ItemDetail } from "#shared/types/hn";

/** 게시글 상세 (REQ-004). 형식이 잘못된 ID는 외부 API를 호출하지 않고 not_found로 응답합니다 (AC-009-3). */
export default defineEventHandler(async (event): Promise<ItemDetail> => {
  const id = getRouterParam(event, "id");
  if (!isItemId(id)) throw createHnError("not_found");

  return parseItem(await fetchHn(event, `item/${id}`));
});
