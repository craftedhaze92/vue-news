/**
 * SSR에서 실패한 쿼리의 오류 객체(HnApiError)를 클라이언트로 전달합니다.
 * Nuxt payload는 클래스 인스턴스를 그대로 직렬화하지 못하므로 reducer와 reviver를 등록합니다.
 * 이것이 없으면 서버는 오류 화면, 클라이언트는 로딩 화면으로 시작해 하이드레이션 불일치가 생깁니다.
 */
export default definePayloadPlugin(() => {
  definePayloadReducer("HnApiError", (value) =>
    value instanceof HnApiError ? { kind: value.kind, statusCode: value.statusCode } : undefined,
  );
  definePayloadReviver(
    "HnApiError",
    (data: { kind: HnApiErrorKind; statusCode: number | null }) =>
      new HnApiError(data.kind, data.statusCode),
  );
});
