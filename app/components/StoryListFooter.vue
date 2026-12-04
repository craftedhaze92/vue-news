<script setup lang="ts">
/**
 * 목록 끝의 무한 스크롤 상태 표시입니다 (REQ-013).
 * 상태는 부모가 전달하는 TanStack Query 값만 사용하고, 이 컴포넌트는 자체 로딩 상태를 갖지 않습니다 (H-1).
 */
const props = defineProps<{
  hasItems: boolean
  hasNextPage: boolean
  isFetchingNextPage: boolean
  isNextPageError: boolean
}>()

const emit = defineEmits<{ loadMore: [] }>()

const sentinel = useTemplateRef<HTMLElement>('sentinel')
const { isVisible, isInViewportNow, resync } = useInViewport(sentinel)

// 목록 끝이 보이면 다음 페이지를 자동으로 요청합니다 (AC-013-1).
// 다음 페이지 요청이 실패한 상태에서는 자동으로 다시 요청하지 않습니다. 실패가 반복되는 것을 막습니다 (AC-013-4).
// flush: 'post'로 DOM 갱신 후에 실행하고, 실제 위치를 다시 확인합니다. 페이지가 추가된 직후에는
// isVisible에 이전 값이 남아 있어 다음 페이지를 연달아 요청할 수 있기 때문입니다.
// 저장된 값은 "보임"인데 실제로는 화면 밖이면 값이 오래된 것이므로 감시를 다시 등록합니다.
// 그렇지 않으면 사용자가 다시 끝까지 스크롤해도 알림이 오지 않아 자동 로딩이 멈출 수 있습니다.
watchEffect(() => {
  if (!isVisible.value || !props.hasNextPage || props.isFetchingNextPage || props.isNextPageError) return
  if (isInViewportNow()) emit('loadMore')
  else resync()
}, { flush: 'post' })
</script>

<template>
  <div class="footer">
    <div
      v-if="isFetchingNextPage"
      role="status"
      aria-live="polite"
    >
      다음 게시글을 불러오는 중입니다.
    </div>
    <div
      v-else-if="isNextPageError"
      role="alert"
    >
      <p>다음 게시글을 불러오지 못했습니다.</p>
      <button
        type="button"
        @click="emit('loadMore')"
      >
        다음 게시글 다시 불러오기
      </button>
    </div>
    <!-- 키보드와 보조기기 사용자를 위해 자동 로딩과 별도로 항상 제공합니다 (AC-013-8). -->
    <button
      v-else-if="hasNextPage"
      type="button"
      @click="emit('loadMore')"
    >
      더 보기
    </button>
    <p v-else-if="hasItems">
      마지막 게시글입니다.
    </p>
    <div
      v-if="hasNextPage && !isNextPageError"
      ref="sentinel"
      class="sentinel"
      aria-hidden="true"
    />
  </div>
</template>

<style scoped>
.footer {
  padding: 16px;
  color: #555;
  text-align: center;
}

.footer p {
  margin: 0 0 8px;
}

button {
  min-height: 44px;
  padding: 0 20px;
}

.sentinel {
  height: 1px;
}
</style>
