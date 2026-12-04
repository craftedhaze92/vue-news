import { z } from 'zod'
import type { Story } from '#shared/types/hn'
import { createHnError } from './hn-error'

/**
 * HNPWA 목록 항목 스키마입니다.
 * 표시용 필드는 누락을 허용하고 기본값으로 채웁니다 (REQ-008).
 * 식별자(id)가 없거나 배열이 아니면 형식 오류로 봅니다 (NFR-002).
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
})

const rawStoryListSchema = z.array(rawStorySchema)

export function parseStoryList(raw: unknown): Story[] {
  const result = rawStoryListSchema.safeParse(raw)
  if (!result.success) throw createHnError('invalid_response')

  return result.data.map(item => ({
    id: item.id,
    title: item.title ?? '',
    points: item.points ?? 0,
    user: item.user || null,
    timeAgo: item.time_ago ?? '',
    commentsCount: item.comments_count ?? 0,
    url: item.url ?? '',
    domain: item.domain || null,
  }))
}
