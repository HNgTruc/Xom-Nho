import { FRIEND_MESSAGES } from "@xom-nho/api";
import { z } from "zod";

/** Tab của trang `/ban-be`, nằm trên URL (`?tab=`) để chia sẻ, nút quay lại giữ đúng tab. */
export const FRIENDS_TABS = ["ban-be", "loi-moi", "da-gui"] as const;

export type FriendsTab = (typeof FRIENDS_TABS)[number];

export const FRIENDS_TAB_LABELS: Record<FriendsTab, string> = {
  "ban-be": FRIEND_MESSAGES.TAB_FRIENDS,
  "loi-moi": FRIEND_MESSAGES.TAB_INCOMING,
  "da-gui": FRIEND_MESSAGES.TAB_OUTGOING,
};

export const FRIENDS_TAB_EMPTY: Record<FriendsTab, string> = {
  "ban-be": FRIEND_MESSAGES.FRIENDS_EMPTY,
  "loi-moi": FRIEND_MESSAGES.INCOMING_EMPTY,
  "da-gui": FRIEND_MESSAGES.OUTGOING_EMPTY,
};

/** `?tab=&page=` của `/ban-be`. Đọc bằng `parseSearchParams`: giá trị sai thì về mặc định. */
export const friendsPageSchema = z.object({
  tab: z.enum(FRIENDS_TABS).default("ban-be"),
  page: z.coerce.number().int().min(1).default(1),
});

/** Đường dẫn tới một tab và trang; bỏ giá trị mặc định cho gọn (`/ban-be`, `/ban-be?tab=loi-moi&page=2`). */
export function friendsHref(tab: FriendsTab, page = 1): string {
  const params = new URLSearchParams();
  if (tab !== "ban-be") params.set("tab", tab);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/ban-be?${query}` : "/ban-be";
}
