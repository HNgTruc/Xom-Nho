import { useInfiniteQuery } from "@tanstack/react-query";
import { FRIEND_REQUEST_DIRECTIONS, type PaginationMeta, type UserSummary } from "@xom-nho/api";
import { useMemo } from "react";
import { api } from "@/lib/api";
import { flattenUniqueById, nextPageParam } from "@/lib/flatten-pages";
import { FRIENDS_QUERY_KEY, type FriendsTab } from "./invalidate-friend-lists";

export { FRIENDS_QUERY_KEY, FRIENDS_TABS, type FriendsTab } from "./invalidate-friend-lists";

export type FriendListItem = {
  /** `user.id`, để gộp trang bỏ trùng như bảng tin */
  id: string;
  user: UserSummary;
  /** Lúc thành bạn (tab Bạn bè) hay lúc gửi lời mời (hai tab lời mời), ISO 8601 */
  at: string;
};

type FriendListPage = { data: FriendListItem[]; meta: PaginationMeta };

async function fetchPage(
  tab: FriendsTab,
  page: number,
  signal: AbortSignal,
): Promise<FriendListPage> {
  if (tab === "friends") {
    const { data, meta } = await api.friends.list({ page }, signal);
    return {
      data: data.map((item) => ({ id: item.user.id, user: item.user, at: item.since })),
      meta,
    };
  }
  const direction =
    tab === "incoming" ? FRIEND_REQUEST_DIRECTIONS.INCOMING : FRIEND_REQUEST_DIRECTIONS.OUTGOING;
  const { data, meta } = await api.friends.requests({ page, direction }, signal);
  return {
    data: data.map((item) => ({ id: item.user.id, user: item.user, at: item.createdAt })),
    meta,
  };
}

/**
 * Một danh sách của màn Bạn bè (`GET /friends`, `GET /friends/requests`, docs/api.md mục "Bạn bè, chặn"): 20 người
 * một trang, cuộn vô hạn. `total` lấy từ `meta` của trang đầu để hiện số trên tab.
 */
export function useFriendList(tab: FriendsTab) {
  const query = useInfiniteQuery({
    queryKey: [...FRIENDS_QUERY_KEY, tab],
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) => fetchPage(tab, pageParam, signal),
    getNextPageParam: (lastPage) => nextPageParam(lastPage.meta),
  });
  const items = useMemo(
    () => flattenUniqueById(query.data?.pages.map((page) => page.data) ?? []),
    [query.data],
  );
  return { ...query, items, total: query.data?.pages[0]?.meta.total };
}
