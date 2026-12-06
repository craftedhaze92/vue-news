import type { UserProfile } from "#shared/types/hn";

/** 사용자 정보 (REQ-005) */
export default defineEventHandler(async (event): Promise<UserProfile> => {
  const id = getRouterParam(event, "id");
  if (!isUserId(id)) throw createHnError("not_found");

  return parseUser(await fetchHn(event, `user/${id}`));
});
