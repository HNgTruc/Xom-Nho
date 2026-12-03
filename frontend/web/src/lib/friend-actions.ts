import {
  FRIEND_ACTION_DONE as DONE,
  FRIEND_MESSAGES,
  type FriendAction,
  type FriendshipState,
} from "@xom-nho/api";
import { isApiError } from "@xom-nho/api/api-client";
import { browserApi } from "./browser-api";

export type { FriendAction };

/**
 * Thao tác kết bạn, chặn (docs/api.md mục "Bạn bè, chặn"), dùng ở hồ sơ và trang bạn bè. Mỗi thao tác một lời
 * gọi API và một câu báo khi xong (`FRIEND_ACTION_DONE`, dùng chung với app).
 */
export const FRIEND_ACTIONS: Record<
  FriendAction,
  { send: (userId: string) => Promise<{ data: FriendshipState }>; done: string }
> = {
  add: { send: (id) => browserApi.friends.add(id), done: DONE.add },
  accept: { send: (id) => browserApi.friends.add(id), done: DONE.accept },
  cancel: { send: (id) => browserApi.friends.remove(id), done: DONE.cancel },
  decline: { send: (id) => browserApi.friends.remove(id), done: DONE.decline },
  unfriend: { send: (id) => browserApi.friends.remove(id), done: DONE.unfriend },
  block: { send: (id) => browserApi.blocks.block(id), done: DONE.block },
  unblock: { send: (id) => browserApi.blocks.unblock(id), done: DONE.unblock },
};

/** Câu lỗi để hiện: câu của backend (đã là tiếng Việt, không lộ ai chặn ai), lỗi lạ thì câu chung. */
export function friendErrorText(error: unknown): string {
  return isApiError(error) ? error.message : FRIEND_MESSAGES.FAILED;
}
