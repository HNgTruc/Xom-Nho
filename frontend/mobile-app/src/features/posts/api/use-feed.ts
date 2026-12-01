import { useInfiniteQuery } from "@tanstack/react-query";
import { LIMITS, type PostSort } from "@xom-nho/api";
import { useMemo } from "react";
import { api } from "@/lib/api";
import { flattenUniqueById, nextPageParam } from "@/lib/flatten-pages";

/** Gốc query key của danh sách bài: đăng bài, xóa bài thì làm mới theo khóa này. */
export const FEED_QUERY_KEY = ["posts", "feed"] as const;

/**
 * Bảng tin trang chủ (docs/tinh-nang.md mục 2.1): bài đã đăng, 10 bài một lần, cuộn tới cuối thì tải trang sau.
 * API phân trang theo số trang, nên gộp trang bằng `flattenUniqueById`: có bài mới đăng chen vào lúc đang cuộn
 * thì bài bị đẩy sang trang sau không hiện hai lần.
 */
export function useFeed(sort: PostSort) {
  const query = useInfiniteQuery({
    queryKey: [...FEED_QUERY_KEY, sort],
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      api.posts.list({ page: pageParam, pageSize: LIMITS.PAGE_SIZE_DEFAULT, sort }, signal),
    getNextPageParam: (lastPage) => nextPageParam(lastPage.meta),
  });

  const posts = useMemo(
    () => flattenUniqueById(query.data?.pages.map((page) => page.data) ?? []),
    [query.data],
  );

  return { ...query, posts };
}
