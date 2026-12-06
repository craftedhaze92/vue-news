import sanitizeHtml from "sanitize-html";

/**
 * HN 본문 HTML의 허용 목록입니다 (REQ-010, E-4).
 *
 * - 태그: HN 서식 규칙에 있는 p, a, i, pre, code만 허용합니다.
 *   실제 응답 샘플(게시글 32건)에서는 p, a, i만 관찰되었습니다 (spec 4절 REQ-010).
 * - 링크: http(s)만 허용하고, 원본의 rel/target 값과 관계없이 아래 값으로 덮어씁니다.
 * - 그 밖의 태그는 제거하고 안의 텍스트만 남깁니다. script, style 등은 내용까지 제거합니다(라이브러리 기본값).
 */
const OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: ["p", "a", "i", "pre", "code"],
  allowedAttributes: { a: ["href", "rel", "target"] },
  allowedSchemes: ["http", "https"],
  allowedSchemesAppliedToAttributes: ["href"],
  allowProtocolRelative: false,
  disallowedTagsMode: "discard",
  transformTags: {
    a: sanitizeHtml.simpleTransform("a", { rel: "noopener noreferrer nofollow", target: "_blank" }),
  },
};

export function sanitizeContent(html: string): string {
  return sanitizeHtml(html, OPTIONS);
}
