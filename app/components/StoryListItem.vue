<script setup lang="ts">
import type { Story } from '#shared/types/hn'

const props = defineProps<{ story: Story }>()

const title = computed(() => props.story.title || '(제목 없음)')
const titleLink = computed(() => storyTitleLink(props.story))
const bylineLink = computed(() => storyBylineLink(props.story))
const bylineText = computed(() => props.story.user ?? props.story.domain ?? '')
</script>

<template>
  <li class="story">
    <div class="points">
      {{ story.points }}
    </div>
    <div>
      <p class="title">
        <a
          v-if="titleLink.kind === 'external'"
          :href="titleLink.href"
          target="_blank"
          rel="noopener noreferrer"
        >{{ title }}</a>
        <NuxtLink
          v-else-if="titleLink.kind === 'internal'"
          :to="titleLink.to"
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

.points {
  flex: 0 0 64px;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 60px;
  color: #42b883;
}

.title {
  margin: 0;
}

.title a {
  color: #34495e;
}

.meta {
  color: #828282;
}
</style>
