import { FRIEND_REQUEST_DIRECTIONS, type PaginationMeta, type UserSummary } from "@xom-nho/api";
import { serverApi } from "@/lib/server-api";
import type { FriendsTab } from "../lib/friends-tab";

export type FriendsPageItem = {
  user: UserSummary;
  /** Lúc thành bạn (tab bạn bè) hay lúc gửi lời mời (hai tab lời mời), ISO 8601 */
  at: string;
};

export type FriendsPage = {
  items: FriendsPageItem[];
  meta: PaginationMeta;
  /** Số người ở từng tab, hiện trên thanh tab */
  counts: Record<FriendsTab, number>;
};

/**
 * Dữ liệu trang `/ban-be` (docs/api.md mục "Bạn bè, chặn"), gửi cookie người xem. Gọi cả ba danh sách cùng lúc:
 * tab đang mở lấy đủ trang, hai tab kia chỉ lấy 1 dòng để biết tổng số cho thanh tab.
 */
export async function getFriendsPage(tab: FriendsTab, page: number): Promise<FriendsPage> {
  const query = (forTab: FriendsTab) => (forTab === tab ? { page } : { page: 1, pageSize: 1 });
  const [friends, incoming, outgoing] = await Promise.all([
    serverApi.friends.list(query("ban-be")),
    serverApi.friends.requests({
      ...query("loi-moi"),
      direction: FRIEND_REQUEST_DIRECTIONS.INCOMING,
    }),
    serverApi.friends.requests({
      ...query("da-gui"),
      direction: FRIEND_REQUEST_DIRECTIONS.OUTGOING,
    }),
  ]);

  const counts = {
    "ban-be": friends.meta.total,
    "loi-moi": incoming.meta.total,
    "da-gui": outgoing.meta.total,
  };

  if (tab === "ban-be") {
    return {
      items: friends.data.map((item) => ({ user: item.user, at: item.since })),
      meta: friends.meta,
      counts,
    };
  }
  const requests = tab === "loi-moi" ? incoming : outgoing;
  return {
    items: requests.data.map((item) => ({ user: item.user, at: item.createdAt })),
    meta: requests.meta,
    counts,
  };
}
