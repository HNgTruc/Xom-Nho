import { POST_STATUSES } from "@xom-nho/api";

/** Tab của danh sách bài của tôi: tất cả, hay chỉ bài đang bị ẩn (`?status=ARCHIVED`). */
export type MyPostsTab = "all" | "hidden";

/** Đường dẫn một tab và trang của bài của tôi trên hồ sơ; bỏ giá trị mặc định cho gọn. */
export function myPostsHref(basePath: string, tab: MyPostsTab, page = 1): string {
  const params = new URLSearchParams();
  if (tab === "hidden") params.set("status", POST_STATUSES.ARCHIVED);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `${basePath}?${query}` : basePath;
}
