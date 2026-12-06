/** BFF가 클라이언트에 전달하는 정규화된 데이터 타입입니다. HNPWA 원본 형식과 분리합니다 (NFR-002). */

export interface Story {
  id: number;
  /** 원본에 없으면 빈 문자열입니다. 대체 문구는 화면에서 처리합니다 (AC-008-3). */
  title: string;
  /** 점수가 없으면(Jobs) null입니다. 실제 0점과 구분해 화면에서 숫자를 표시하지 않습니다 (AC-008-2). */
  points: number | null;
  /** Jobs 항목은 작성자가 없습니다. */
  user: string | null;
  timeAgo: string;
  commentsCount: number;
  /** 외부 링크형은 원문 URL, 텍스트형은 `item?id=...` 형태입니다. */
  url: string;
  /** 외부 링크형만 값이 있습니다. 게시글 유형 판별 기준입니다 (spec 2.1절). */
  domain: string | null;
}

/** 게시글 상세입니다 (REQ-004). 댓글은 P1이므로 포함하지 않습니다 (F-3). */
export interface ItemDetail {
  id: number;
  title: string;
  points: number | null;
  user: string | null;
  timeAgo: string;
  commentsCount: number;
  /** 외부 링크형의 http(s) 원문 URL입니다. 텍스트형이면 null입니다 (AC-004-5). */
  externalUrl: string | null;
  /** BFF에서 sanitize한 본문 HTML입니다 (REQ-010). 본문이 없으면 빈 문자열입니다. */
  contentHtml: string;
}

/** 사용자 정보입니다 (REQ-005). 기존 앱과 같은 범위만 제공합니다. */
export interface UserProfile {
  id: string;
  /** HNPWA가 제공하는 상대 시간 문자열입니다. 예) "9 years ago" */
  created: string;
  karma: number;
}

/**
 * BFF 오류 응답의 `data.kind` 값입니다.
 * - not_found: 리소스 없음. 재시도하지 않습니다 (REQ-009).
 * - timeout, upstream_error, invalid_response: 일시적 오류입니다 (REQ-007).
 */
export type HnErrorKind = "not_found" | "timeout" | "upstream_error" | "invalid_response";
