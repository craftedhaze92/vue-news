<script setup lang="ts">
definePageMeta({
  // news, ask, jobs 외의 값은 404 화면으로 보냅니다 (AC-009-2).
  validate: route => isCategory(route.params.category),
})

const route = useRoute()
// validate를 통과한 경우에만 이 페이지가 렌더링되므로, 아래 기본값은 타입을 좁히기 위한 것입니다.
const category = computed<Category>(() => {
  const value = route.params.category
  return isCategory(value) ? value : 'news'
})

const { data, error, isPending, isFetching, refetch, suspense } = useStoriesQuery(category)

// SSR에서 데이터를 미리 조회해 HTML에 목록을 포함합니다. 실패해도 렌더링은 계속되고 오류 화면을 그립니다.
onServerPrefetch(async () => {
  await suspense()
})
</script>

<template>
  <QueryState
    :is-pending="isPending"
    :is-fetching="isFetching"
    :error="error"
    :has-data="data !== undefined"
    :is-empty="data?.length === 0"
    @retry="refetch({ cancelRefetch: false })"
  >
    <ul class="story-list">
      <StoryListItem
        v-for="story in data"
        :key="story.id"
        :story="story"
      />
    </ul>
  </QueryState>
</template>

<style scoped>
.story-list {
  margin: 0;
  padding: 0;
  list-style: none;
}
</style>
