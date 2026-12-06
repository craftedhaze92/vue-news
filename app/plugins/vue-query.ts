import type { DehydratedState } from "@tanstack/vue-query";
import {
  QueryClient,
  VueQueryPlugin,
  defaultShouldDehydrateQuery,
  dehydrate,
  hydrate,
} from "@tanstack/vue-query";

const LIST_STALE_TIME_MS = 60_000; // D-5

/**
 * 서버 상태 캐시(TanStack Query) 설정입니다.
 *
 * - 플러그인은 서버에서 요청마다 실행되므로 QueryClient도 요청마다 새로 만들어집니다.
 *   서버에서 하나를 공유하면 다른 사용자의 요청 결과가 섞일 수 있습니다.
 * - 서버에서 채운 캐시를 payload로 전달해, 클라이언트가 같은 요청을 다시 보내지 않게 합니다.
 */
export default defineNuxtPlugin((nuxtApp) => {
  const queryState = useState<DehydratedState | null>("vue-query", () => null);

  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: LIST_STALE_TIME_MS,
        // 서버에서는 재시도하지 않습니다. SSR 응답이 재시도 시간만큼 늦어지기 때문입니다.
        // 클라이언트는 일시적 오류만 1회 자동 재시도합니다 (D-6, AC-007-6).
        retry: import.meta.server
          ? false
          : (failureCount, error) =>
              failureCount < 1 && !(error instanceof HnApiError && !error.retryable),
        // 하이드레이션 중에는 마운트 시 오류 쿼리를 다시 요청하지 않습니다 (D-12).
        // true이면 SSR에서 실패한 쿼리가 하이드레이션 중 pending으로 초기화되어,
        // 서버가 그린 오류 화면과 클라이언트의 로딩 화면이 달라집니다(하이드레이션 불일치).
        // 하이드레이션이 끝나면 아래에서 true로 되돌립니다 (AC-007-9).
        retryOnMount: false,
      },
    },
  });

  nuxtApp.vueApp.use(VueQueryPlugin, { queryClient });

  if (import.meta.server) {
    nuxtApp.hooks.hook("app:rendered", () => {
      queryState.value = dehydrate(queryClient, {
        // 실패한 쿼리도 전달해야 서버와 클라이언트의 첫 화면이 같습니다.
        shouldDehydrateQuery: (query) =>
          defaultShouldDehydrateQuery(query) || query.state.status === "error",
      });
    });
  }

  if (import.meta.client) {
    nuxtApp.hooks.hook("app:created", () => {
      if (queryState.value) hydrate(queryClient, queryState.value);
    });

    // 첫 하이드레이션이 끝난 뒤 새로 마운트되는 화면은 오류 쿼리를 다시 요청합니다.
    // 카테고리 전환 시 페이지가 새로 마운트되므로, 이것이 없으면 오류가 났던 화면에
    // 다시 들어와도 오래된 오류가 계속 표시됩니다 (R-6, AC-007-9).
    // 옵션 기본값은 쿼리를 쓰는 컴포넌트가 만들어질 때 읽히므로, 이미 화면에 있는 쿼리에는 영향이 없습니다.
    nuxtApp.hooks.hookOnce("app:suspense:resolve", () => {
      const defaults = queryClient.getDefaultOptions();
      queryClient.setDefaultOptions({
        ...defaults,
        queries: { ...defaults.queries, retryOnMount: true },
      });
    });
  }
});
