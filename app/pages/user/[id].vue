<script setup lang="ts">
definePageMeta({
  validate: route => isUserId(route.params.id),
})

const route = useRoute()
// validate를 통과한 경우에만 렌더링되므로, 아래 기본값은 타입을 좁히기 위한 것입니다.
const id = computed(() => {
  const value = route.params.id
  return isUserId(value) ? value : ''
})

const { data: user, error, isPending, isFetching, refetch, suspense } = useUserQuery(id)

const setNotFoundStatus = useServerNotFoundStatus()
onServerPrefetch(async () => {
  await suspense()
  setNotFoundStatus(error.value)
})
</script>

<template>
  <section class="user">
    <QueryState
      :is-pending="isPending"
      :is-fetching="isFetching"
      :error="error"
      :has-data="user !== undefined"
      not-found-text="사용자를 찾을 수 없습니다."
      @retry="refetch({ cancelRefetch: false })"
    >
      <div
        v-if="user"
        class="profile"
      >
        <UserIcon />
        <div>
          <h1>{{ user.id }}</h1>
          <dl>
            <dt>가입</dt>
            <dd>{{ user.created }}</dd>
            <dt>Karma</dt>
            <dd>{{ user.karma }}</dd>
          </dl>
        </div>
      </div>
    </QueryState>
  </section>
</template>

<style scoped>
.user {
  padding: 0 16px 24px;
}

.profile {
  display: flex;
  gap: 12px;
  align-items: center;
}

h1 {
  margin: 16px 0 4px;
  font-size: 1.4rem;
}

dl {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 2px 12px;
  margin: 0;
  color: #555;
}

dd {
  margin: 0;
}
</style>
