/**
 * SSR에서 리소스가 없으면 HTTP 상태 코드를 404로 설정합니다 (AC-009-4, AC-009-5, F-4).
 * 화면 내용은 "찾을 수 없음"인데 200을 반환하면, 검색 엔진이나 링크 미리보기가 정상 페이지로 오인합니다.
 *
 * 요청 이벤트는 setup 단계에서 받아 둡니다. Nuxt composable은 `await` 이후에 호출하면
 * 실행 컨텍스트를 잃을 수 있기 때문입니다.
 */
export function useServerNotFoundStatus() {
  const event = useRequestEvent();

  return (error: unknown) => {
    if (event && error instanceof HnApiError && error.kind === "not_found") {
      setResponseStatus(event, 404);
    }
  };
}
