<script setup lang="ts">
definePageMeta({
  // news, ask, jobs 외의 값은 404 화면으로 보냅니다 (AC-009-2).
  validate: (route) => isCategory(route.params.category),
});

const route = useRoute();
// validate를 통과한 경우에만 이 페이지가 렌더링되므로, 아래 기본값은 타입을 좁히기 위한 것입니다.
const category = computed<Category>(() => {
  const value = route.params.category;
  return isCategory(value) ? value : "news";
});

const {
  data,
  error,
  isPending,
  isFetching,
  refetch,
  suspense,
  fetchNextPage,
  hasNextPage,
  isFetchingNextPage,
  isFetchNextPageError,
} = useStoriesQuery(category);

/** 불러온 페이지를 이어 붙인 목록입니다. 페이지 사이의 중복 게시글은 한 번만 표시합니다 (AC-013-5). */
const stories = computed(() => (data.value ? mergePages(data.value.pages) : undefined));

/**
 * 다음 페이지를 요청합니다 (REQ-013).
 * cancelRefetch: false - 요청 중에 다시 호출되면 새 요청을 만들지 않고 진행 중인 요청을 사용합니다 (AC-013-9).
 * 기본값(true)이면 진행 중인 요청을 취소하고 같은 페이지를 다시 요청합니다.
 */
function loadMore() {
  if (!hasNextPage.value || isFetchingNextPage.value) return;
  void fetchNextPage({ cancelRefetch: false });
}

// SSR에서 데이터를 미리 조회해 HTML에 목록을 포함합니다. 실패해도 렌더링은 계속되고 오류 화면을 그립니다.
onServerPrefetch(async () => {
  await suspense();
});

const browse = useBrowseStore();
watch(category, (value) => browse.visitList(value), { immediate: true });

/**
 * 목록으로 돌아왔을 때 마지막으로 선택한 게시글 링크에 포커스를 복원합니다 (AC-011-7).
 * 스크롤 위치는 라우터(Nuxt 기본 scrollBehavior)가 복원하므로 포커스는 preventScroll로 옮깁니다.
 */
const listRef = useTemplateRef<HTMLOListElement>("list");
const highlightedId = ref<number | null>(null);

async function restoreFocus(id: number) {
  highlightedId.value = id;
  await nextTick();
  listRef.value
    ?.querySelector<HTMLElement>(`[data-story-id="${id}"] .title a`)
    ?.focus({ preventScroll: true });
}

onMounted(() => {
  const id = browse.takeSelectedItemId(category.value);
  if (id === null) return;
  if (stories.value) {
    if (stories.value.some((story) => story.id === id)) void restoreFocus(id);
    return;
  }
  // 캐시가 없으면 첫 데이터가 도착했을 때 한 번만 확인합니다.
  // 계속 기다리면 무한 스크롤로 나중에 그 게시글이 나타날 때 읽던 도중 포커스가 이동합니다 (M-2).
  const stop = watch(stories, (list) => {
    if (!list) return;
    stop();
    if (list.some((story) => story.id === id)) void restoreFocus(id);
  });
});
</script>

<template>
  <QueryState
    :is-pending="isPending"
    :is-fetching="isFetching"
    :error="isFetchNextPageError ? null : error"
    :has-data="stories !== undefined"
    :is-empty="stories?.length === 0"
    @retry="refetch({ cancelRefetch: false })"
  >
    <!-- 순서 있는 목록입니다. 보조기기에도 순서가 전달되고, 순번은 중복 제거 후의 순서를 따릅니다 (AC-001-4). -->
    <ol ref="list" class="story-list">
      <StoryListItem
        v-for="(story, index) in stories"
        :key="story.id"
        :story="story"
        :rank="index + 1"
        :highlighted="story.id === highlightedId"
        @select="(id) => browse.selectItem(id, category)"
      />
    </ol>
    <!-- 다음 페이지 실패는 목록 상단(D-8 안내)이 아니라 목록 끝에서 안내합니다 (AC-013-4). -->
    <StoryListFooter
      :has-items="(stories?.length ?? 0) > 0"
      :has-next-page="hasNextPage"
      :is-fetching-next-page="isFetchingNextPage"
      :is-next-page-error="isFetchNextPageError"
      @load-more="loadMore"
    />
  </QueryState>
</template>

<style scoped>
.story-list {
  margin: 0;
  padding: 0;
  list-style: none;
}
</style>
