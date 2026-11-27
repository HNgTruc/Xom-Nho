import { FRIEND_MESSAGES, type FriendshipState } from "@xom-nho/api";
import { isApiError } from "@xom-nho/api/api-client";
import { browserApi } from "./browser-api";

/**
 * Thao tác kết bạn, chặn (docs/api.md mục "Bạn bè, chặn"), dùng ở hồ sơ và trang bạn bè. Mỗi thao tác một lời
 * gọi API và một câu báo khi xong. Kết bạn và chấp nhận cùng là `PUT /friends/:userId`; hủy lời mời, từ chối,
 * hủy kết bạn cùng là `DELETE`, chỉ khác câu báo.
 */
export type FriendAction =
  "add" | "accept" | "cancel" | "decline" | "unfriend" | "block" | "unblock";

export const FRIEND_ACTIONS: Record<
  FriendAction,
  { send: (userId: string) => Promise<{ data: FriendshipState }>; done: string }
> = {
  add: { send: (id) => browserApi.friends.add(id), done: FRIEND_MESSAGES.REQUEST_SENT },
  accept: { send: (id) => browserApi.friends.add(id), done: FRIEND_MESSAGES.ACCEPTED },
  cancel: { send: (id) => browserApi.friends.remove(id), done: FRIEND_MESSAGES.REQUEST_CANCELLED },
  decline: { send: (id) => browserApi.friends.remove(id), done: FRIEND_MESSAGES.DECLINED },
  unfriend: { send: (id) => browserApi.friends.remove(id), done: FRIEND_MESSAGES.UNFRIENDED },
  block: { send: (id) => browserApi.blocks.block(id), done: FRIEND_MESSAGES.BLOCKED },
  unblock: { send: (id) => browserApi.blocks.unblock(id), done: FRIEND_MESSAGES.UNBLOCKED },
};

/** Câu lỗi để hiện: câu của backend (đã là tiếng Việt, không lộ ai chặn ai), lỗi lạ thì câu chung. */
export function friendErrorText(error: unknown): string {
  return isApiError(error) ? error.message : FRIEND_MESSAGES.FAILED;
}
