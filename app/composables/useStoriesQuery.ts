import { useInfiniteQuery } from "@tanstack/vue-query";

/**
 * 카테고리 목록 쿼리입니다 (REQ-001, REQ-002, REQ-013).
 *
 * 쿼리 키에 카테고리를 넣어 카테고리마다 캐시를 분리합니다. 화면은 현재 카테고리의 키만 구독하므로,
 * 늦게 도착한 다른 카테고리의 응답은 화면에 나타나지 않습니다.
 * 같은 이유로 이전 키의 데이터를 잠시 보여 주는 placeholderData는 사용하지 않습니다.
 *
 * 무한 스크롤의 페이지 상태(다음 페이지 존재, 요청 중, 오류)는 이 쿼리에서만 관리합니다 (H-1).
 * 캐시가 만료되면 TanStack Query는 불러온 모든 페이지를 순서대로 다시 요청합니다.
 */
export function useStoriesQuery(category: MaybeRefOrGetter<Category>) {
  const requestFetch = useRequestFetch();

  return useInfiniteQuery({
    queryKey: computed(() => ["stories", toValue(category)] as const),
    // signal: 쿼리가 취소되면(키 변경 등) 진행 중인 요청도 함께 중단합니다.
    queryFn: ({ queryKey: [, current], pageParam, signal }) =>
      withApiError(signal, () =>
        requestFetch(`/api/stories/${current}`, {
          query: { page: pageParam },
          signal,
          timeout: CLIENT_TIMEOUT_MS,
          retry: 0,
        }),
      ),
    initialPageParam: 1,
    getNextPageParam: (lastPage, _allPages, lastPageParam) =>
      nextPageParam(lastPage, lastPageParam),
  });
}
