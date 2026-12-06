import { createError } from "h3";
import type { HnErrorKind } from "#shared/types/hn";

const STATUS_BY_KIND: Record<HnErrorKind, number> = {
  not_found: 404,
  timeout: 504,
  upstream_error: 502,
  invalid_response: 502,
};

/** BFF의 모든 오류 응답은 `data.kind`를 가집니다. 클라이언트는 이 값으로 화면 상태와 재시도 여부를 정합니다. */
export function createHnError(kind: HnErrorKind) {
  return createError({
    statusCode: STATUS_BY_KIND[kind],
    statusMessage: kind,
    data: { kind },
  });
}
