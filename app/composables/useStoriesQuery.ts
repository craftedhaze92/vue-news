import { useQuery } from '@tanstack/vue-query'

/**
 * 카테고리 목록 쿼리입니다 (REQ-001, REQ-002).
 *
 * 쿼리 키에 카테고리를 넣어 카테고리마다 캐시를 분리합니다. 화면은 현재 카테고리의 키만 구독하므로,
 * 늦게 도착한 다른 카테고리의 응답은 화면에 나타나지 않습니다.
 * 같은 이유로 이전 키의 데이터를 잠시 보여 주는 placeholderData는 사용하지 않습니다.
 */
export function useStoriesQuery(category: MaybeRefOrGetter<Category>) {
  const requestFetch = useRequestFetch()

  return useQuery({
    queryKey: computed(() => ['stories', toValue(category)] as const),
    // signal: 쿼리가 취소되면(키 변경 등) 진행 중인 요청도 함께 중단합니다.
    queryFn: ({ queryKey: [, current], signal }) =>
      withApiError(signal, () =>
        requestFetch(`/api/stories/${current}`, { signal, timeout: CLIENT_TIMEOUT_MS, retry: 0 })),
  })
}
