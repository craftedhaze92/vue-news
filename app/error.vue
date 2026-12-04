<script setup lang="ts">
import type { NuxtError } from '#app'

/** 정의되지 않은 경로, 형식이 잘못된 ID 등 페이지 단위 오류 화면입니다 (AC-009-2, AC-009-3). */
const props = defineProps<{ error: NuxtError }>()

const isNotFound = computed(() => props.error.statusCode === 404)

// 오류 상태를 해제해야 목록 화면이 다시 렌더링됩니다.
function goToList() {
  clearError({ redirect: '/news' })
}
</script>

<template>
  <div>
    <AppHeader />
    <main class="error">
      <h1>{{ isNotFound ? '페이지를 찾을 수 없습니다' : '문제가 발생했습니다' }}</h1>
      <p>
        <a
          href="/news"
          @click.prevent="goToList"
        >목록으로 이동</a>
      </p>
    </main>
  </div>
</template>

<style>
body {
  margin: 0;
  font-family: system-ui, sans-serif;
}
</style>

<style scoped>
.error {
  padding: 24px 16px;
}
</style>
