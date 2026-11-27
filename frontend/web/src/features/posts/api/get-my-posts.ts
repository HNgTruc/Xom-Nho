import type { ListMyPostsQuery } from "@xom-nho/api";
import { serverApi } from "@/lib/server-api";

/**
 * Một trang bài của chính người đang xem (`GET /me/posts`), mọi trạng thái, mới tạo trước: hồ sơ của mình thấy cả
 * bài bị trưởng xóm ẩn kèm lý do. Lỗi ném tiếp cho ErrorBoundary.
 */
export function getMyPosts(query: ListMyPostsQuery) {
  return serverApi.me.posts(query);
}
