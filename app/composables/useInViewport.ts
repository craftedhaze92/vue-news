/**
 * 대상 요소가 화면(뷰포트) 근처에 있는지 확인합니다 (REQ-013).
 *
 * - `isVisible`: IntersectionObserver가 알려 주는 상태입니다. 요소가 화면에 들어오거나 나갈 때 바뀌므로
 *   "다시 확인할 시점"을 알려 주는 반응형 신호로 사용합니다.
 * - `isInViewportNow()`: 호출 시점의 실제 위치를 측정합니다.
 *
 * 두 가지를 함께 쓰는 이유: IntersectionObserver 알림은 다음 프레임에 비동기로 도착합니다.
 * 그래서 목록이 길어진 직후에는 `isVisible`에 이전 값(보임)이 남아 있어, 그 값만 믿으면
 * 이미 화면 밖으로 밀려난 요소 때문에 다음 페이지를 연달아 요청하게 됩니다.
 * root를 지정하지 않으므로 창 스크롤을 기준으로 동작합니다. 스크롤 복원도 창 스크롤 기준입니다.
 */
export function useInViewport(target: Readonly<Ref<Element | null | undefined>>, marginPx = 200) {
  const isVisible = ref(false)
  let observer: IntersectionObserver | null = null

  onMounted(() => {
    observer = new IntersectionObserver((entries) => {
      isVisible.value = entries.some(entry => entry.isIntersecting)
    }, { rootMargin: `${marginPx}px` })

    watch(target, (element, previous) => {
      if (previous) observer?.unobserve(previous)
      isVisible.value = false
      if (element) observer?.observe(element)
    }, { immediate: true })
  })

  onBeforeUnmount(() => observer?.disconnect())

  function isInViewportNow(): boolean {
    const element = target.value
    if (!element) return false
    const rect = element.getBoundingClientRect()
    return rect.top < window.innerHeight + marginPx && rect.bottom > -marginPx
  }

  return { isVisible: readonly(isVisible), isInViewportNow }
}
