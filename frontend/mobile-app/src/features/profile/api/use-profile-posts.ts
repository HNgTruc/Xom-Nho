import { useInfiniteQuery } from "@tanstack/react-query";
import { LIMITS, POST_STATUSES } from "@xom-nho/api";
import { useMemo } from "react";
import { api } from "@/lib/api";
import { flattenUniqueById, nextPageParam } from "@/lib/flatten-pages";

/** Tab bài của tôi trên hồ sơ của mình (như web): Tất cả, hay chỉ bài đang bị ẩn. */
export type MyPostsTab = "all" | "hidden";

/**
 * Bài của tôi (`GET /me/posts`, docs/tinh-nang.md mục 1.3): mọi trạng thái, mới tạo trước, 10 bài một lần; tab
 * Đang ẩn lọc `status=ARCHIVED`. Gộp trang bằng `flattenUniqueById` như bảng tin.
 */
export function useMyPosts(tab: MyPostsTab, enabled: boolean) {
  const query = useInfiniteQuery({
    queryKey: ["posts", "mine", tab],
    enabled,
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      api.me.posts(
        {
          page: pageParam,
          pageSize: LIMITS.PAGE_SIZE_DEFAULT,
          status: tab === "hidden" ? POST_STATUSES.ARCHIVED : undefined,
        },
        signal,
      ),
    getNextPageParam: (lastPage) => nextPageParam(lastPage.meta),
  });
  const posts = useMemo(
    () => flattenUniqueById(query.data?.pages.map((page) => page.data) ?? []),
    [query.data],
  );
  return { ...query, posts };
}

/** Bài đã đăng của một người (`GET /posts?author=`), cho hồ sơ người khác. */
export function useAuthorPosts(username: string | null | undefined, enabled: boolean) {
  const query = useInfiniteQuery({
    queryKey: ["posts", "author", username],
    enabled: enabled && Boolean(username),
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      api.posts.list(
        { author: username!, page: pageParam, pageSize: LIMITS.PAGE_SIZE_DEFAULT },
        signal,
      ),
    getNextPageParam: (lastPage) => nextPageParam(lastPage.meta),
  });
  const posts = useMemo(
    () => flattenUniqueById(query.data?.pages.map((page) => page.data) ?? []),
    [query.data],
  );
  return { ...query, posts };
}
