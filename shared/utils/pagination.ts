/**
 * 목록 페이지 규칙입니다 (REQ-013).
 * HNPWA는 페이지당 최대 30건을 반환하고, 마지막 페이지 이후에는 HTTP 200과 빈 배열을 반환합니다.
 * News는 10페이지, Ask는 2페이지, Jobs는 1페이지를 제공합니다 (U-11, 2026-12-04 확인).
 */
export const PAGE_SIZE = 30;
/** HNPWA가 제공하는 최대 페이지입니다 (G-4). News는 정확히 30건으로 끝나므로 건수만으로는 끝을 알 수 없습니다. */
export const MAX_PAGES = 10;

export function isPageParam(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= MAX_PAGES;
}

/** 30건 미만이거나 최대 페이지에 도달하면 다음 페이지가 없습니다. */
export function nextPageParam(
  lastPage: readonly unknown[],
  lastPageParam: number,
): number | undefined {
  if (lastPage.length < PAGE_SIZE || lastPageParam >= MAX_PAGES) return undefined;
  return lastPageParam + 1;
}

/**
 * 페이지를 이어 붙이면서 같은 게시글은 처음 나온 것만 남깁니다 (AC-013-5).
 * 페이지를 요청하는 사이에 순위가 바뀌면 같은 게시글이 두 페이지에 걸쳐 나타날 수 있습니다.
 */
export function mergePages<T extends { id: number }>(pages: readonly (readonly T[])[]): T[] {
  const seen = new Set<number>();
  const merged: T[] = [];
  for (const page of pages) {
    for (const item of page) {
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      merged.push(item);
    }
  }
  return merged;
}
