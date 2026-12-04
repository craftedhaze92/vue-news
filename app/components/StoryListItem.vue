<script setup lang="ts">
import type { Story } from '#shared/types/hn'

const props = defineProps<{
  story: Story
  /** 목록으로 돌아왔을 때 마지막으로 선택했던 항목인지 여부입니다 (AC-011-7). */
  highlighted?: boolean
}>()

const emit = defineEmits<{ select: [id: number] }>()

const title = computed(() => props.story.title || '(제목 없음)')
const titleLink = computed(() => storyTitleLink(props.story))
const bylineLink = computed(() => storyBylineLink(props.story))
const bylineText = computed(() => props.story.user ?? props.story.domain ?? '')
</script>

<template>
  <li
    class="story"
    :class="{ highlighted }"
    :data-story-id="story.id"
  >
    <!-- 점수가 없는 게시글(Jobs)은 영역만 유지하고 숫자를 표시하지 않습니다. 0점으로 오해하지 않게 합니다 (AC-008-2). -->
    <div class="points">
      <template v-if="story.points !== null">
        {{ story.points }}
      </template>
    </div>
    <div>
      <p class="title">
        <a
          v-if="titleLink.kind === 'external'"
          :href="titleLink.href"
          target="_blank"
          rel="noopener noreferrer"
          @click="emit('select', story.id)"
        >{{ title }}</a>
        <NuxtLink
          v-else-if="titleLink.kind === 'internal'"
          :to="titleLink.to"
          @click="emit('select', story.id)"
        >
          {{ title }}
        </NuxtLink>
        <span v-else>{{ title }}</span>
      </p>
      <small class="meta">
        <span v-if="story.timeAgo">{{ story.timeAgo }}</span>
        <template v-if="bylineText">
          by
          <a
            v-if="bylineLink.kind === 'external'"
            :href="bylineLink.href"
            target="_blank"
            rel="noopener noreferrer"
          >{{ bylineText }}</a>
          <NuxtLink
            v-else-if="bylineLink.kind === 'internal'"
            :to="bylineLink.to"
          >
            {{ bylineText }}
          </NuxtLink>
          <span v-else>{{ bylineText }}</span>
        </template>
      </small>
    </div>
  </li>
</template>

<style scoped>
.story {
  display: flex;
  align-items: center;
  border-bottom: 1px solid #eee;
}

.story.highlighted {
  background-color: #eef8f3;
}

.points {
  flex: 0 0 64px;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 60px;
  color: #42b883;
}

.story > div:last-child {
  flex: 1;
  min-width: 0;
}

.title {
  margin: 0;
}

/* 제목 링크를 블록으로 만들어 터치 영역 높이를 44px 이상 확보합니다 (AC-012-2). */
.title a {
  display: block;
  box-sizing: border-box;
  min-height: 44px;
  padding-top: 10px;
  color: #34495e;
  overflow-wrap: anywhere;
}

.meta {
  display: block;
  padding-bottom: 8px;
  color: #828282;
}

.meta a {
  color: #5a6b7b;
}
</style>
