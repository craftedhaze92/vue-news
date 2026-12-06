export const CLIENT_TIMEOUT_MS = 15_000; // BFF의 외부 API 타임아웃(10초)보다 길게 둡니다.

/**
 * BFF 요청의 실패를 HnApiError로 변환합니다.
 *
 * 요청 자체는 호출하는 쪽에서 `useRequestFetch()`로 보냅니다. 그래야 Nitro가 서버 라우트에서 추론한
 * 응답 타입이 그대로 유지되고, SSR 중에는 원래 요청의 쿠키와 헤더가 BFF 호출에 전달됩니다.
 * (전역 `$fetch`는 서버 내부 호출에서 쿠키를 전달하지 않습니다.)
 *
 * 요청에는 반드시 `retry: 0`을 지정합니다. ofetch는 GET 실패 시 기본으로 1회 즉시 재시도하므로,
 * TanStack Query의 재시도와 겹쳐 요청 횟수가 두 배가 됩니다. 재시도 정책은 QueryClient 한 곳에서 관리합니다.
 */
export async function withApiError<T>(signal: AbortSignal, request: () => Promise<T>): Promise<T> {
  try {
    return await request();
  } catch (error) {
    // 취소된 요청(쿼리 키 변경 등)은 TanStack Query가 처리하도록 원래 오류를 그대로 전달합니다.
    if (signal.aborted) throw error;
    throw toHnApiError(error);
  }
}
