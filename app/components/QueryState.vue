<script setup lang="ts">
/**
 * 서버 데이터 화면의 공통 상태 표시입니다 (REQ-006, REQ-007, REQ-008).
 * Phase 2에서는 기본 상태만 구현하고, 캐시가 있을 때의 비차단 안내(D-8) 등은 Phase 3에서 추가합니다.
 */
const props = defineProps<{
  isPending: boolean
  isFetching: boolean
  error: unknown
  isEmpty: boolean
}>()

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
    v-else-if="apiError"
    class="state"
    role="alert"
  >
    <p v-if="apiError.kind === 'not_found'">
      요청한 내용을 찾을 수 없습니다.
    </p>
    <template v-else>
      <p>내용을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.</p>
      <button
        type="button"
        :disabled="isFetching"
        @click="emit('retry')"
      >
        {{ isFetching ? '다시 불러오는 중' : '다시 시도' }}
      </button>
    </template>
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
