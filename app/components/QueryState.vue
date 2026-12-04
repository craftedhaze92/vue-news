<script setup lang="ts">
/**
 * 서버 데이터 화면의 공통 상태 표시입니다 (REQ-006, REQ-007, REQ-008, REQ-009, spec 6절).
 *
 * - 표시할 데이터가 없을 때: 로딩, 찾을 수 없음, 오류(재시도), 빈 결과 중 하나를 표시합니다.
 * - 데이터가 있는데 갱신이 실패했을 때: 데이터를 유지하고 비차단 안내를 함께 표시합니다 (D-8, AC-007-5).
 */
const props = withDefaults(defineProps<{
  isPending: boolean
  isFetching: boolean
  error: unknown
  hasData: boolean
  isEmpty?: boolean
  notFoundText?: string
}>(), {
  isEmpty: false,
  notFoundText: '요청한 내용을 찾을 수 없습니다.',
})

const emit = defineEmits<{ retry: [] }>()

// 찾을 수 없음 화면의 목록 링크는 마지막으로 본 목록으로 이동합니다 (M-4, AC-004-6과 같은 기준).
const browse = useBrowseStore()

const apiError = computed(() => (props.error ? toHnApiError(props.error) : null))

// 재시도 중에는 버튼을 비활성화합니다. 요청 중복은 부모의 refetch({ cancelRefetch: false })가 막습니다 (AC-007-3).
function retry() {
  if (!props.isFetching) emit('retry')
}
</script>

<template>
  <div
    v-if="isPending"
    class="state"
    role="status"
    aria-live="polite"
  >
    불러오는 중입니다.
  </div>
  <div
    v-else-if="apiError?.kind === 'not_found' && !hasData"
    class="state"
    role="alert"
  >
    <p>{{ notFoundText }}</p>
    <NuxtLink :to="browse.listPath">
      목록으로 이동
    </NuxtLink>
  </div>
  <div
    v-else-if="apiError && !hasData"
    class="state"
    role="alert"
  >
    <p>내용을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.</p>
    <button
      type="button"
      :disabled="isFetching"
      @click="retry"
    >
      {{ isFetching ? '다시 불러오는 중' : '다시 시도' }}
    </button>
  </div>
  <template v-else>
    <!-- 캐시 내용이 있는데 리소스가 없어졌으면 다시 요청해도 같으므로 재시도 버튼을 두지 않습니다 (M-5, AC-007-10). -->
    <div
      v-if="apiError?.kind === 'not_found'"
      class="stale-notice"
      role="alert"
    >
      <span>이 내용은 더 이상 존재하지 않을 수 있습니다. 이전에 불러온 내용을 표시합니다.</span>
    </div>
    <div
      v-else-if="apiError"
      class="stale-notice"
      role="alert"
    >
      <span>최신 정보를 불러오지 못했습니다. 이전에 불러온 내용을 표시합니다.</span>
      <button
        type="button"
        :disabled="isFetching"
        @click="retry"
      >
        {{ isFetching ? '다시 불러오는 중' : '다시 시도' }}
      </button>
    </div>
    <div
      v-if="isEmpty"
      class="state"
    >
      표시할 게시글이 없습니다.
    </div>
    <slot v-else />
  </template>
</template>

<style scoped>
.state {
  padding: 24px 16px;
  color: #555;
}

.stale-notice {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  padding: 8px 16px;
  color: #5c3c00;
  background-color: #fff4d6;
}
</style>
