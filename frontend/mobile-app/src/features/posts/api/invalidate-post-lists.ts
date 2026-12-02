import type { QueryClient } from "@tanstack/react-query";

/** Gốc query key của hồ sơ (`GET /users/:username`): số bài trên hồ sơ đổi khi đăng, xóa bài. */
export const PROFILE_QUERY_KEY = ["users"] as const;

/**
 * Làm mới mọi danh sách bài sau khi đăng, sửa, xóa bài: bảng tin (`["posts", "feed"]`), tìm kiếm
 * (`["posts", "search"]`), bài của tôi (`["posts", "mine"]`), bài trên hồ sơ (`["posts", "author"]`), và hồ sơ (số
 * bài). Không đụng chi tiết bài (`["posts", "detail"]`): nơi gọi tự đặt hay xóa dữ liệu chi tiết.
 * `lazy` (bình luận mới đổi số bình luận trên thẻ): chỉ đánh dấu cũ, tải lại khi mở lại danh sách, và không đụng
 * hồ sơ.
 */
export function invalidatePostLists(
  queryClient: QueryClient,
  { lazy = false }: { lazy?: boolean } = {},
): Promise<void> {
  const lists = queryClient.invalidateQueries({
    predicate: (query) => query.queryKey[0] === "posts" && query.queryKey[1] !== "detail",
    refetchType: lazy ? "none" : "active",
  });
  if (lazy) return lists;
  return Promise.all([lists, queryClient.invalidateQueries({ queryKey: PROFILE_QUERY_KEY })]).then(
    () => undefined,
  );
}
