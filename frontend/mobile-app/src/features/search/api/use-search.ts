import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import { LIMITS } from "@xom-nho/api";
import { useMemo } from "react";
import { api } from "@/lib/api";
import { flattenUniqueById, nextPageParam } from "@/lib/flatten-pages";

export const SEARCH_QUERY_KEY = ["posts", "search"] as const;

/**
 * Kết quả tìm bài (`GET /search`, docs/tinh-nang.md mục 2.5): 10 bài một lần, cuộn tới cuối thì tải trang sau, gộp
 * trang bằng `flattenUniqueById` như bảng tin. Từ khóa rỗng: không gọi backend. Đổi từ khóa hay danh mục thì giữ kết
 * quả cũ trên màn tới khi có kết quả mới (`keepPreviousData`), để danh sách không nháy trắng mỗi lần gõ.
 */
export function useSearch(term: string, category: string | undefined) {
  const query = useInfiniteQuery({
    queryKey: [...SEARCH_QUERY_KEY, term, category ?? null],
    enabled: term.length > 0,
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      api.search.posts(
        { q: term, category, page: pageParam, pageSize: LIMITS.PAGE_SIZE_DEFAULT },
        signal,
      ),
    getNextPageParam: (lastPage) => nextPageParam(lastPage.meta),
    placeholderData: keepPreviousData,
  });

  const posts = useMemo(
    () => flattenUniqueById(query.data?.pages.map((page) => page.data) ?? []),
    [query.data],
  );
  const total = query.data?.pages[0]?.meta.total ?? 0;

  return { ...query, posts, total };
}
