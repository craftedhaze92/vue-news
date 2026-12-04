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

const browse = useBrowseStore()
watch(category, value => browse.visitList(value), { immediate: true })

/**
 * 목록으로 돌아왔을 때 마지막으로 선택한 게시글 링크에 포커스를 복원합니다 (AC-011-7).
 * 스크롤 위치는 라우터(Nuxt 기본 scrollBehavior)가 복원하므로 포커스는 preventScroll로 옮깁니다.
 */
const listRef = useTemplateRef<HTMLUListElement>('list')
const highlightedId = ref<number | null>(null)

async function restoreFocus(id: number) {
  highlightedId.value = id
  await nextTick()
  listRef.value?.querySelector<HTMLElement>(`[data-story-id="${id}"] .title a`)?.focus({ preventScroll: true })
}

onMounted(() => {
  const id = browse.takeSelectedItemId()
  if (id === null) return
  if (data.value?.some(story => story.id === id)) {
    void restoreFocus(id)
    return
  }
  // 캐시가 없으면 데이터가 도착한 뒤에 복원합니다.
  const stop = watch(data, (stories) => {
    if (!stories?.some(story => story.id === id)) return
    stop()
    void restoreFocus(id)
  })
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
    <ul
      ref="list"
      class="story-list"
    >
      <StoryListItem
        v-for="story in data"
        :key="story.id"
        :story="story"
        :highlighted="story.id === highlightedId"
        @select="browse.selectItem"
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
