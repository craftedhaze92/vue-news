import { z } from "zod";
import type { ItemDetail, Story, UserProfile } from "#shared/types/hn";
import { isSafeExternalUrl } from "#shared/utils/validation";
import { createHnError } from "./hn-error";
import { sanitizeContent } from "./sanitize";

/**
 * HNPWA 응답 스키마입니다.
 * 표시용 필드는 누락을 허용하고 기본값으로 채웁니다 (REQ-008).
 * 식별자(id)가 없거나 구조가 다르면 형식 오류로 봅니다 (NFR-002).
 */
const rawStorySchema = z.object({
  id: z.number().int(),
  title: z.string().nullish(),
  points: z.number().nullish(),
  user: z.string().nullish(),
  time_ago: z.string().nullish(),
  comments_count: z.number().nullish(),
  url: z.string().nullish(),
  domain: z.string().nullish(),
});

const rawStoryListSchema = z.array(rawStorySchema);

const rawItemSchema = rawStorySchema.extend({
  content: z.string().nullish(),
});

const rawUserSchema = z.object({
  id: z.string(),
  created: z.string().nullish(),
  karma: z.number().nullish(),
});

function toStory(item: z.infer<typeof rawStorySchema>): Story {
  return {
    id: item.id,
    title: item.title ?? "",
    points: item.points ?? null,
    user: item.user || null,
    timeAgo: item.time_ago ?? "",
    commentsCount: item.comments_count ?? 0,
    url: item.url ?? "",
    domain: item.domain || null,
  };
}

export function parseStoryList(raw: unknown): Story[] {
  const result = rawStoryListSchema.safeParse(raw);
  if (!result.success) throw createHnError("invalid_response");
  return result.data.map(toStory);
}

/** HNPWA는 존재하지 않는 게시글에 HTTP 200과 본문 null을 반환합니다 (spec 7.4절). */
export function parseItem(raw: unknown): ItemDetail {
  if (raw === null) throw createHnError("not_found");
  const result = rawItemSchema.safeParse(raw);
  if (!result.success) throw createHnError("invalid_response");

  const { url, domain, title, points, user, timeAgo, commentsCount, id } = toStory(result.data);
  return {
    id,
    title,
    points,
    user,
    timeAgo,
    commentsCount,
    externalUrl: domain && isSafeExternalUrl(url) ? url : null,
    contentHtml: sanitizeContent(result.data.content ?? ""),
  };
}

/** HNPWA는 존재하지 않는 사용자에 HTTP 200과 본문 null을 반환합니다 (spec 7.4절). */
export function parseUser(raw: unknown): UserProfile {
  if (raw === null) throw createHnError("not_found");
  const result = rawUserSchema.safeParse(raw);
  if (!result.success) throw createHnError("invalid_response");

  return {
    id: result.data.id,
    created: result.data.created ?? "",
    karma: result.data.karma ?? 0,
  };
}
