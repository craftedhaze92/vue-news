import { useQuery } from "@tanstack/vue-query";

/**
 * 게시글 상세 쿼리입니다 (REQ-004).
 * 쿼리 키에 ID를 넣어 게시글마다 캐시를 분리합니다. 다른 게시글로 이동하면 새 키가 되므로,
 * 데이터가 도착하기 전까지 이전 게시글이 아니라 로딩 상태가 표시됩니다 (AC-004-2).
 */
export function useItemQuery(id: MaybeRefOrGetter<string>) {
  const requestFetch = useRequestFetch();

  return useQuery({
    queryKey: computed(() => ["item", toValue(id)] as const),
    queryFn: ({ queryKey: [, current], signal }) =>
      withApiError(signal, () =>
        requestFetch(`/api/items/${current}`, { signal, timeout: CLIENT_TIMEOUT_MS, retry: 0 }),
      ),
  });
}
