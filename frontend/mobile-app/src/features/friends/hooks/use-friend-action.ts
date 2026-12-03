import { useQueryClient } from "@tanstack/react-query";
import { FRIEND_ACTION_DONE, type FriendAction, type PublicProfile } from "@xom-nho/api";
import { useCallback, useState } from "react";
import { AccessibilityInfo } from "react-native";
import { useMe } from "@/features/auth";
import { PROFILE_QUERY_KEY } from "@/features/posts/api/invalidate-post-lists";
import { type FriendsTab, invalidateFriendLists } from "../api/invalidate-friend-lists";
import { friendErrorText, SEND_FRIEND_ACTION } from "../lib/friend-actions";

type Target = { id: string; username: string | null };

/**
 * Chạy một thao tác kết bạn, chặn với một người (hồ sơ, dòng trong màn Bạn bè). Đang gửi: `pending` cho biết nút
 * nào hiện vòng quay; nơi gọi khóa các nút khác. Xong thì:
 * - hồ sơ người kia đã tải (nếu có) nhận ngay quan hệ và số bạn mới (`FriendshipState` là trạng thái sau thao tác),
 *   không tải lại
 * - hồ sơ của mình tải lại (số bạn bè đổi khi chấp nhận, hủy kết bạn, chặn)
 * - ba danh sách bạn bè làm mới (`keep`: xem `invalidateFriendLists`)
 * - trình đọc màn hình đọc câu báo (`FRIEND_ACTION_DONE`)
 *
 * Lỗi: `error` giữ câu lỗi kèm id người đó tới lần bấm sau. Trả `true` khi thành công.
 */
export function useFriendAction({ keep }: { keep?: FriendsTab } = {}) {
  const queryClient = useQueryClient();
  const { me } = useMe();
  const myUsername = me?.username;
  const [pending, setPending] = useState<{ action: FriendAction; userId: string } | null>(null);
  const [error, setError] = useState<{ userId: string; text: string } | null>(null);

  const run = useCallback(
    async (action: FriendAction, target: Target): Promise<boolean> => {
      setPending({ action, userId: target.id });
      setError(null);
      try {
        const { data } = await SEND_FRIEND_ACTION[action](target.id);
        if (target.username) {
          queryClient.setQueryData<PublicProfile>(
            [...PROFILE_QUERY_KEY, target.username],
            (old) =>
              old && { ...old, relationship: data.relationship, friendCount: data.friendCount },
          );
        }
        if (myUsername) {
          void queryClient.invalidateQueries({ queryKey: [...PROFILE_QUERY_KEY, myUsername] });
        }
        void invalidateFriendLists(queryClient, keep);
        AccessibilityInfo.announceForAccessibility(FRIEND_ACTION_DONE[action]);
        return true;
      } catch (caught) {
        const text = friendErrorText(caught);
        setError({ userId: target.id, text });
        AccessibilityInfo.announceForAccessibility(text);
        return false;
      } finally {
        setPending(null);
      }
    },
    [queryClient, myUsername, keep],
  );

  return { pending, error, run };
}
