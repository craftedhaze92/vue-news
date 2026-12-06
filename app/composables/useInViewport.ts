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
 * - `resync()`: 저장된 값과 실제 위치가 다를 때 호출합니다. 관찰 시점 사이에 요소가 밀려났다가 다시 보이면
 *   IntersectionObserver는 변화를 보지 못해 알림을 보내지 않습니다. 그러면 `isVisible`이 true로 고정되어
 *   다시 확인할 신호가 사라집니다. 값을 초기화하고 감시를 다시 등록하면, 등록 직후 현재 상태를 반드시 한 번 알려 줍니다.
 * root를 지정하지 않으므로 창 스크롤을 기준으로 동작합니다. 스크롤 복원도 창 스크롤 기준입니다.
 */
export function useInViewport(target: Readonly<Ref<Element | null | undefined>>, marginPx = 200) {
  const isVisible = ref(false);
  let observer: IntersectionObserver | null = null;

  onMounted(() => {
    observer = new IntersectionObserver(
      (entries) => {
        isVisible.value = entries.some((entry) => entry.isIntersecting);
      },
      { rootMargin: `${marginPx}px` },
    );

    watch(
      target,
      (element, previous) => {
        if (previous) observer?.unobserve(previous);
        isVisible.value = false;
        if (element) observer?.observe(element);
      },
      { immediate: true },
    );
  });

  onBeforeUnmount(() => observer?.disconnect());

  function resync() {
    const element = target.value;
    isVisible.value = false;
    if (!observer || !element) return;
    observer.unobserve(element);
    observer.observe(element);
  }

  /**
   * IntersectionObserver와 같은 기준으로 판정합니다. IntersectionObserver는 경계에 닿은(edge-adjacent) 요소도
   * 교차로 봅니다. 경계를 제외하면 두 판정이 경계에서 엇갈려, 호출하는 쪽의 resync가 매 프레임 반복됩니다 (M-1).
   */
  function isInViewportNow(): boolean {
    const element = target.value;
    if (!element) return false;
    const rect = element.getBoundingClientRect();
    return rect.top <= window.innerHeight + marginPx && rect.bottom >= -marginPx;
  }

  return { isVisible: readonly(isVisible), isInViewportNow, resync };
}
