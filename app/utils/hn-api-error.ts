import type { HnErrorKind } from "#shared/types/hn";

/** network: BFF에 도달하지 못한 경우(오프라인 등)입니다. */
export type HnApiErrorKind = HnErrorKind | "network";

const KINDS: readonly string[] = [
  "not_found",
  "timeout",
  "upstream_error",
  "invalid_response",
  "network",
];

function isHnApiErrorKind(value: unknown): value is HnApiErrorKind {
  return typeof value === "string" && KINDS.includes(value);
}

/** 화면 상태와 재시도 여부를 판단하는 클라이언트 오류 타입입니다 (REQ-007, REQ-009). */
export class HnApiError extends Error {
  constructor(
    readonly kind: HnApiErrorKind,
    readonly statusCode: number | null,
  ) {
    super(kind);
    this.name = "HnApiError";
  }

  /** 리소스 없음은 다시 요청해도 결과가 같으므로 재시도하지 않습니다. */
  get retryable(): boolean {
    return this.kind !== "not_found";
  }
}

/** $fetch 오류를 HnApiError로 변환합니다. BFF 오류 응답은 `{ statusCode, data: { kind } }` 형태입니다. */
export function toHnApiError(error: unknown): HnApiError {
  if (error instanceof HnApiError) return error;

  const statusCode = readNumber(error, "statusCode");
  const kind = readKind(error);
  if (kind) return new HnApiError(kind, statusCode);
  if (statusCode === null) return new HnApiError("network", null);
  return new HnApiError(statusCode === 404 ? "not_found" : "upstream_error", statusCode);
}

function readNumber(source: unknown, key: string): number | null {
  if (typeof source !== "object" || source === null || !(key in source)) return null;
  const value: unknown = Reflect.get(source, key);
  return typeof value === "number" ? value : null;
}

function readKind(error: unknown): HnApiErrorKind | null {
  if (typeof error !== "object" || error === null || !("data" in error)) return null;

  const body: unknown = error.data;
  if (typeof body !== "object" || body === null || !("data" in body)) return null;

  const detail: unknown = body.data;
  if (typeof detail !== "object" || detail === null || !("kind" in detail)) return null;
  return isHnApiErrorKind(detail.kind) ? detail.kind : null;
}
