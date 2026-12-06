import { useQuery } from "@tanstack/vue-query";

/** 사용자 정보 쿼리입니다 (REQ-005). */
export function useUserQuery(id: MaybeRefOrGetter<string>) {
  const requestFetch = useRequestFetch();

  return useQuery({
    queryKey: computed(() => ["user", toValue(id)] as const),
    queryFn: ({ queryKey: [, current], signal }) =>
      withApiError(signal, () =>
        requestFetch(`/api/users/${current}`, { signal, timeout: CLIENT_TIMEOUT_MS, retry: 0 }),
      ),
  });
}
