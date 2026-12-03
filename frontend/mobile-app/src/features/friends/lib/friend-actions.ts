import {
  blockTitle,
  FRIEND_MESSAGES,
  type FriendAction,
  type FriendshipState,
  unfriendTitle,
} from "@xom-nho/api";
import { isApiError } from "@xom-nho/api/api-client";
import { Alert } from "react-native";
import { api } from "@/lib/api";

/**
 * Lời gọi API của từng thao tác kết bạn, chặn (docs/api.md mục "Bạn bè, chặn"), như `FRIEND_ACTIONS` của web. Câu
 * báo khi xong dùng chung `FRIEND_ACTION_DONE` của `@xom-nho/api`.
 */
export const SEND_FRIEND_ACTION: Record<
  FriendAction,
  (userId: string) => Promise<{ data: FriendshipState }>
> = {
  add: (id) => api.friends.add(id),
  accept: (id) => api.friends.add(id),
  cancel: (id) => api.friends.remove(id),
  decline: (id) => api.friends.remove(id),
  unfriend: (id) => api.friends.remove(id),
  block: (id) => api.blocks.block(id),
  unblock: (id) => api.blocks.unblock(id),
};

/** Câu lỗi để hiện: câu của backend (đã là tiếng Việt, không lộ ai chặn ai), lỗi mạng hay lỗi lạ thì câu chung. */
export function friendErrorText(error: unknown): string {
  return isApiError(error) ? error.message : FRIEND_MESSAGES.FAILED;
}

/**
 * Hỏi lại trước khi Hủy kết bạn hay Chặn (MASTER mục 8, chữ như hộp hỏi lại của web): hộp thoại của hệ điều hành,
 * nút giữ nguyên ở bên trái, nút làm màu đỏ. Lỗi (nếu có) hiện trên màn sau khi hộp đóng.
 */
export function confirmFriendAction(
  kind: "unfriend" | "block",
  name: string,
  onConfirm: () => void,
): void {
  const isBlock = kind === "block";
  Alert.alert(
    isBlock ? blockTitle(name) : unfriendTitle(name),
    isBlock ? FRIEND_MESSAGES.BLOCK_DESCRIPTION : FRIEND_MESSAGES.UNFRIEND_DESCRIPTION,
    [
      {
        text: isBlock ? FRIEND_MESSAGES.BLOCK_CANCEL : FRIEND_MESSAGES.UNFRIEND_KEEP,
        style: "cancel",
      },
      {
        text: isBlock ? FRIEND_MESSAGES.BLOCK : FRIEND_MESSAGES.UNFRIEND,
        style: "destructive",
        onPress: onConfirm,
      },
    ],
  );
}
