import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export const CATEGORIES_QUERY_KEY = ["categories"] as const;

/**
 * Danh mục theo thứ tự hiển thị (`GET /categories`): chọn danh mục khi viết bài, lọc khi tìm kiếm. Ít khi đổi nên
 * giữ 10 phút mới tải lại.
 */
export function useCategories() {
  return useQuery({
    queryKey: CATEGORIES_QUERY_KEY,
    queryFn: async ({ signal }) => (await api.categories.list(signal)).data,
    staleTime: 10 * 60 * 1000,
  });
}
