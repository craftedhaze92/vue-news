/** 외부로 여는 링크는 http(s)만 허용합니다. `javascript:`, `data:`, 프로토콜 상대 URL을 막습니다. */
export function isSafeExternalUrl(url: string): boolean {
  return /^https?:\/\//i.test(url);
}

/** 게시글 ID는 양의 정수 문자열만 허용합니다 (AC-009-3). */
export function isItemId(value: unknown): value is string {
  return typeof value === "string" && /^[1-9]\d{0,15}$/.test(value);
}

/** 사용자 ID는 HN 계정 규칙(영문, 숫자, `_`, `-`)만 허용합니다. */
export function isUserId(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{1,32}$/.test(value);
}
