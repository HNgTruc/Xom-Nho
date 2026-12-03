import type { QueryClient } from "@tanstack/react-query";

/** Ba danh sách của màn Bạn bè: bạn bè, lời mời nhận được, lời mời đã gửi. */
export const FRIENDS_TABS = ["friends", "incoming", "outgoing"] as const;
export type FriendsTab = (typeof FRIENDS_TABS)[number];

/** Gốc query key của ba danh sách (`["friends", tab]`). */
export const FRIENDS_QUERY_KEY = ["friends"] as const;

/**
 * Làm mới ba danh sách sau một thao tác kết bạn, chặn. `keep`: danh sách đang xem trên màn Bạn bè chỉ bị đánh dấu
 * cũ, không tải lại ngay, để dòng vừa bấm không biến mất dưới tay người dùng (như web); đổi tab hay kéo để làm mới
 * thì mới tải lại.
 */
export function invalidateFriendLists(queryClient: QueryClient, keep?: FriendsTab): Promise<void> {
  return Promise.all(
    FRIENDS_TABS.map((tab) =>
      queryClient.invalidateQueries({
        queryKey: [...FRIENDS_QUERY_KEY, tab],
        refetchType: tab === keep ? "none" : "active",
      }),
    ),
  ).then(() => undefined);
}
