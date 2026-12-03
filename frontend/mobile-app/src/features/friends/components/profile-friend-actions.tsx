import {
  FRIEND_MESSAGES,
  type FriendAction,
  type PublicProfile,
  relationshipView,
} from "@xom-nho/api";
import { LockOpen, UserCheck, UserMinus, UserPlus, UserX } from "lucide-react-native";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { ActionSheet } from "@/components/action-sheet";
import { AppButton } from "@/components/app-button";
import { font, space, text } from "@/theme";
import { useTheme } from "@/theme/use-theme";
import type { useFriendAction } from "../hooks/use-friend-action";
import { confirmFriendAction } from "../lib/friend-actions";

const ICON = { size: 18, strokeWidth: 2 } as const;

/**
 * Hàng nút quan hệ ở cuối đầu hồ sơ người khác (docs/tinh-nang.md mục 1.3, 1.5; như `FriendActions` của web, chốt
 * 2026-12-03): Kết bạn, Hủy lời mời, Chấp nhận / Từ chối, Bạn bè (mở bảng chọn có Hủy kết bạn, hỏi lại trước), Bỏ
 * chặn. Người kia bị cấm hay đang chặn mình: không có nút, không nói lý do. Chặn nằm trong nút "…" trên ảnh bìa
 * (`UserProfileScreen`). Nút Nhắn tin thêm ở đợt Tin nhắn.
 *
 * Đang gửi: nút vừa bấm hiện vòng quay, mọi nút khác khóa. Xong thì nút tự đổi theo quan hệ mới, trình đọc màn
 * hình đọc câu báo. Lỗi hiện chữ `destructive` dưới hàng nút tới lần bấm sau.
 */
export function ProfileFriendActions({
  profile,
  friend,
}: {
  profile: PublicProfile;
  /** Dùng chung với mục Chặn trong nút "…", để cả hai cùng khóa khi đang gửi */
  friend: ReturnType<typeof useFriendAction>;
}) {
  const { colors } = useTheme();
  const [sheetOpen, setSheetOpen] = useState(false);
  const view = relationshipView(profile.relationship);
  const target = { id: profile.id, username: profile.username };
  const busy = friend.pending !== null;
  const error = friend.error?.userId === profile.id ? friend.error.text : null;

  if (view.kind === "self" || (view.kind === "hidden" && !error)) return null;

  const button = (action: FriendAction) => ({
    loading: friend.pending?.action === action,
    disabled: busy,
    onPress: () => void friend.run(action, target),
  });
  const onPrimary = colors.primaryForeground;
  const onOutline = colors.foreground;

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        {view.kind === "add" ? (
          <AppButton
            {...button("add")}
            label={FRIEND_MESSAGES.ADD}
            icon={<UserPlus {...ICON} color={onPrimary} />}
          />
        ) : null}

        {view.kind === "outgoing" ? (
          <AppButton
            {...button("cancel")}
            variant="outline"
            label={FRIEND_MESSAGES.CANCEL_REQUEST}
            icon={<UserX {...ICON} color={onOutline} />}
          />
        ) : null}

        {view.kind === "incoming" ? (
          <>
            {view.canAccept ? (
              <AppButton
                {...button("accept")}
                label={FRIEND_MESSAGES.ACCEPT_SHORT}
                accessibilityLabel={FRIEND_MESSAGES.ACCEPT}
                icon={<UserCheck {...ICON} color={onPrimary} />}
              />
            ) : null}
            <AppButton {...button("decline")} variant="outline" label={FRIEND_MESSAGES.DECLINE} />
          </>
        ) : null}

        {view.kind === "friends" ? (
          <AppButton
            variant="outline"
            label={FRIEND_MESSAGES.FRIENDS}
            loading={friend.pending?.action === "unfriend"}
            disabled={busy}
            onPress={() => setSheetOpen(true)}
            icon={<UserCheck {...ICON} color={onOutline} />}
          />
        ) : null}

        {view.kind === "blocked" ? (
          <AppButton
            {...button("unblock")}
            variant="outline"
            label={FRIEND_MESSAGES.UNBLOCK}
            icon={<LockOpen {...ICON} color={onOutline} />}
          />
        ) : null}
      </View>

      {error ? (
        <Text
          accessibilityLiveRegion="polite"
          style={[text.sm, font.medium, { color: colors.destructive }]}
        >
          {error}
        </Text>
      ) : null}

      <ActionSheet
        visible={sheetOpen}
        title={profile.name}
        onClose={() => setSheetOpen(false)}
        actions={[
          {
            label: FRIEND_MESSAGES.UNFRIEND,
            destructive: true,
            icon: <UserMinus size={20} strokeWidth={2} color={colors.destructive} />,
            onPress: () =>
              confirmFriendAction(
                "unfriend",
                profile.name,
                () => void friend.run("unfriend", target),
              ),
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space[2] },
  row: { flexDirection: "row", flexWrap: "wrap", gap: space[2] },
});
