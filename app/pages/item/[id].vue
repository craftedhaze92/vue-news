<script setup lang="ts">
definePageMeta({
  // 숫자가 아닌 ID는 API를 호출하지 않고 404 화면으로 보냅니다 (AC-009-3).
  validate: route => isItemId(route.params.id),
})

const route = useRoute()
// validate를 통과한 경우에만 렌더링되므로, 아래 기본값은 타입을 좁히기 위한 것입니다.
const id = computed(() => {
  const value = route.params.id
  return isItemId(value) ? value : ''
})

const { data: item, error, isPending, isFetching, refetch, suspense } = useItemQuery(id)

const browse = useBrowseStore()
const router = useRouter()

/**
 * "목록으로" 링크입니다 (AC-004-6).
 * 직전 히스토리 항목이 그 목록이면 뒤로가기로 이동합니다. 저장된 스크롤 위치가 복원되고,
 * 히스토리에 같은 목록이 중복으로 쌓이지 않습니다. 그 밖의 경우(URL 직접 진입 등)에는 목록으로 이동합니다.
 */
function backToList(event: MouseEvent) {
  // 보조 키나 가운데 버튼 클릭(새 탭 등)은 브라우저 기본 동작에 맡깁니다 (M-3).
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  if (router.options.history.state.back === browse.listPath) router.back()
  else void navigateTo(browse.listPath)
}

const setNotFoundStatus = useServerNotFoundStatus()
onServerPrefetch(async () => {
  await suspense()
  setNotFoundStatus(error.value)
})
</script>

<template>
  <article class="item">
    <a
      class="back"
      :href="browse.listPath"
      @click="backToList"
    >← 목록으로</a>
    <QueryState
      :is-pending="isPending"
      :is-fetching="isFetching"
      :error="error"
      :has-data="item !== undefined"
      not-found-text="게시글을 찾을 수 없습니다."
      @retry="refetch({ cancelRefetch: false })"
    >
      <template v-if="item">
        <header>
          <h1>{{ item.title || '(제목 없음)' }}</h1>
          <div class="byline">
            <UserIcon />
            <p>
              <NuxtLink
                v-if="item.user"
                :to="`/user/${item.user}`"
              >
                {{ item.user }}
              </NuxtLink>
              <span v-if="item.timeAgo"> · {{ item.timeAgo }}</span>
              <span v-if="item.points !== null"> · {{ item.points }} points</span>
            </p>
          </div>
          <p v-if="item.externalUrl">
            <a
              :href="item.externalUrl"
              target="_blank"
              rel="noopener noreferrer"
            >원문 보기</a>
          </p>
        </header>
        <!-- BFF에서 allowlist로 sanitize한 HTML만 렌더링합니다 (REQ-010, server/utils/sanitize.ts). -->
        <!-- eslint-disable vue/no-v-html -->
        <div
          class="content"
          v-html="item.contentHtml"
        />
        <!-- eslint-enable vue/no-v-html -->
      </template>
    </QueryState>
  </article>
</template>

<style scoped>
.item {
  padding: 12px 16px 24px;
}

.back {
  color: #35495e;
}

h1 {
  font-size: 1.4rem;
  overflow-wrap: anywhere;
}

/* 공백 없는 긴 URL이 화면 밖으로 넘치지 않게 합니다. 코드 블록은 아래에서 내부 스크롤로 처리합니다 (AC-012-3). */
.content {
  overflow-wrap: anywhere;
}

.byline {
  display: flex;
  gap: 8px;
  align-items: center;
}

.byline p {
  margin: 0;
  color: #555;
}

.byline a {
  color: #35495e;
}

.content :deep(pre) {
  overflow-x: auto;
}
</style>
