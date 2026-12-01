/**
 * Gộp các trang của danh sách cuộn vô hạn thành một mảng, bỏ mục trùng `id` (giữ lần xuất hiện đầu).
 *
 * Feed phân trang theo số trang (`?page=`): có bài mới đăng trong lúc đang cuộn thì mọi bài dời xuống một chỗ, trang
 * sau trả lại bài cuối của trang trước. Lọc theo `id` ở đây thay vì đổi API sang con trỏ.
 */
export function flattenUniqueById<T extends { id: string }>(pages: readonly (readonly T[])[]): T[] {
  const seen = new Set<string>();
  const items: T[] = [];
  for (const page of pages) {
    for (const item of page) {
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      items.push(item);
    }
  }
  return items;
}

/** Trang kế tiếp cho `useInfiniteQuery` từ `meta` của danh sách phân trang; hết trang thì `undefined`. */
export function nextPageParam(meta: { page: number; totalPages: number }): number | undefined {
  return meta.page < meta.totalPages ? meta.page + 1 : undefined;
}
