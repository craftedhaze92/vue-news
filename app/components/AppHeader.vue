<script setup lang="ts">
const LABELS: Record<Category, string> = { news: 'News', ask: 'Ask', jobs: 'Jobs' }
</script>

<template>
  <header class="app-header">
    <nav aria-label="카테고리">
      <ul>
        <li
          v-for="category in CATEGORIES"
          :key="category"
        >
          <NuxtLink :to="`/${category}`">
            {{ LABELS[category] }}
          </NuxtLink>
        </li>
      </ul>
    </nav>
  </header>
</template>

<style scoped>
.app-header {
  background-color: #42b883;
}

ul {
  display: flex;
  gap: 4px;
  margin: 0;
  padding: 0 8px;
  list-style: none;
}

/* 터치 영역 높이를 44px 이상 확보합니다 (AC-012-2). */
a {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 0 14px;
  color: #fff;
  text-decoration: none;
}

a.router-link-active {
  color: #35495e;
  font-weight: 600;
  text-decoration: underline;
}
</style>
