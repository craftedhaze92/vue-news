/**
 * 목록 화면과 상세 화면이 공유하는 탐색 맥락입니다 (E-3, NFR-008).
 * 서버 데이터는 저장하지 않습니다. 서버 데이터는 TanStack Query 캐시에만 있습니다.
 */
export const useBrowseStore = defineStore("browse", () => {
  /** 마지막으로 본 목록 카테고리입니다. 상세 화면의 "목록으로" 링크가 사용합니다 (AC-004-6). */
  const lastListCategory = ref<Category | null>(null);
  /**
   * 목록에서 마지막으로 선택한 게시글과 그 카테고리입니다. 목록으로 돌아왔을 때 포커스를 복원합니다 (AC-011-7).
   * 같은 게시글이 여러 카테고리에 나타날 수 있으므로, 선택한 카테고리로 돌아왔을 때만 복원합니다 (M-2).
   */
  const lastSelection = ref<{ id: number; category: Category } | null>(null);

  /** URL로 직접 진입해 본 목록이 없으면 News로 돌아갑니다. */
  const listPath = computed(() => `/${lastListCategory.value ?? "news"}`);

  function visitList(category: Category) {
    lastListCategory.value = category;
  }

  function selectItem(id: number, category: Category) {
    lastSelection.value = { id, category };
  }

  /**
   * 복원할 게시글 ID를 한 번만 꺼냅니다. 다른 카테고리면 null을 반환합니다.
   * 어느 경우든 값을 비워, 이후 카테고리를 오갈 때 같은 항목으로 포커스가 다시 이동하지 않게 합니다.
   */
  function takeSelectedItemId(category: Category): number | null {
    const selection = lastSelection.value;
    lastSelection.value = null;
    return selection?.category === category ? selection.id : null;
  }

  return { lastListCategory, lastSelection, listPath, visitList, selectItem, takeSelectedItemId };
});
