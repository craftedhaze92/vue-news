import type { Story } from "#shared/types/hn";
import { isSafeExternalUrl } from "#shared/utils/validation";

export type StoryLink =
  | { kind: "external"; href: string }
  | { kind: "internal"; to: string }
  | { kind: "none" };

/**
 * 게시글 제목의 이동 규칙입니다 (REQ-003, spec 2.1절).
 * 판별 기준은 `domain` 유무입니다. Ask 목록에는 `type: "link"`이면서 domain이 없는 텍스트형 게시글이 섞여 있습니다.
 */
export function storyTitleLink(story: Story): StoryLink {
  if (!story.domain) return { kind: "internal", to: `/item/${story.id}` };
  return isSafeExternalUrl(story.url) ? { kind: "external", href: story.url } : { kind: "none" };
}

/** 작성자 영역의 이동 규칙입니다. 작성자가 없으면(Jobs) 도메인을 원문 링크로 표시합니다 (AC-003-4). */
export function storyBylineLink(story: Story): StoryLink {
  if (story.user) return { kind: "internal", to: `/user/${story.user}` };
  if (story.domain && isSafeExternalUrl(story.url)) return { kind: "external", href: story.url };
  return { kind: "none" };
}
