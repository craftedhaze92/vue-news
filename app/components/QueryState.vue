<script setup lang="ts">
/**
 * 서버 데이터 화면의 공통 상태 표시입니다 (REQ-006, REQ-007, REQ-008, REQ-009).
 * 캐시가 있을 때의 비차단 안내(D-8) 등은 3-4에서 추가합니다.
 */
const props = withDefaults(defineProps<{
  isPending: boolean
  isFetching: boolean
  error: unknown
  isEmpty?: boolean
  notFoundText?: string
}>(), {
  isEmpty: false,
  notFoundText: '요청한 내용을 찾을 수 없습니다.',
})

const emit = defineEmits<{ retry: [] }>()

const apiError = computed(() => (props.error ? toHnApiError(props.error) : null))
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
    v-else-if="apiError?.kind === 'not_found'"
    class="state"
    role="alert"
  >
    <p>{{ notFoundText }}</p>
    <NuxtLink to="/news">
      목록으로 이동
    </NuxtLink>
  </div>
  <div
    v-else-if="apiError"
    class="state"
    role="alert"
  >
    <p>내용을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.</p>
    <button
      type="button"
      :disabled="isFetching"
      @click="emit('retry')"
    >
      {{ isFetching ? '다시 불러오는 중' : '다시 시도' }}
    </button>
  </div>
  <div
    v-else-if="isEmpty"
    class="state"
  >
    표시할 게시글이 없습니다.
  </div>
  <slot v-else />
</template>

<style scoped>
.state {
  padding: 24px 16px;
  color: #555;
}
</style>
