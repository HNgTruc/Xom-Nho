import {
  FRIEND_MESSAGES,
  type FriendAction,
  formatDate,
  formatRelativeTime,
  friendRowActionsLabel,
  friendSinceLabel,
} from "@xom-nho/api";
import { Ellipsis, UserCheck, UserX } from "lucide-react-native";
import { memo } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { AppButton } from "@/components/app-button";
import { Avatar } from "@/components/avatar";
import { GlassPanel } from "@/components/glass";
import { UserLink } from "@/components/user-link";
import { font, radius, space, text } from "@/theme";
import { useTheme } from "@/theme/use-theme";
import type { FriendListItem, FriendsTab } from "../api/use-friend-list";

const AVATAR_SIZE = 48;
const ICON = { size: 18, strokeWidth: 2 } as const;

/**
 * Một người trong màn Bạn bè (như `UserRow` + `FriendRowActions` của web): tấm `glass` bo `radius-xl` như thẻ bài, ảnh đại diện
 * 48 và tên (bấm mở hồ sơ), dòng phụ "Bạn bè từ …" hay giờ gửi lời mời. Nút theo danh sách:
 * - Bạn bè: nút "…" tròn 44 cùng hàng tên, mở bảng chọn Hủy kết bạn (`onMore`)
 * - Lời mời: Chấp nhận, Từ chối chia đôi hàng dưới tên
 * - Đã gửi: Hủy lời mời dưới tên
 *
 * Xong thì dòng vẫn nằm nguyên chỗ, nút thay bằng câu kết quả (`done`, "Hai bạn đã là bạn bè."): danh sách không xô
 * dưới tay người dùng; đổi tab hay kéo để làm mới thì danh sách mới tải lại.
 */
export const FriendRow = memo(function FriendRow({
  item,
  tab,
  now,
  done,
  pendingAction,
  busy,
  error,
  onAction,
  onMore,
}: {
  item: FriendListItem;
  tab: FriendsTab;
  now: Date;
  done: string | undefined;
  /** Thao tác đang gửi của chính dòng này */
  pendingAction: FriendAction | null;
  /** Đang gửi một thao tác (dòng nào cũng vậy): khóa mọi nút */
  busy: boolean;
  error: string | null;
  onAction: (action: FriendAction, item: FriendListItem) => void;
  onMore: (item: FriendListItem) => void;
}) {
  const { colors } = useTheme();
  const { user } = item;
  const meta =
    tab === "friends"
      ? friendSinceLabel(formatDate(item.at, now))
      : formatRelativeTime(item.at, now);
  const button = (action: FriendAction) => ({
    loading: pendingAction === action,
    disabled: busy,
    onPress: () => onAction(action, item),
  });

  return (
    <GlassPanel style={styles.panel}>
      <View style={styles.top}>
        <UserLink user={user}>
          <Avatar user={user} size={AVATAR_SIZE} />
        </UserLink>
        <UserLink user={user} hiddenFromReader style={styles.names}>
          <Text numberOfLines={1} style={[text.base, font.semibold, { color: colors.foreground }]}>
            {user.name}
          </Text>
          <Text numberOfLines={1} style={[text.sm, { color: colors.mutedForeground }]}>
            {meta}
          </Text>
        </UserLink>
        {tab === "friends" && !done ? (
          <Pressable
            onPress={() => onMore(item)}
            disabled={busy}
            accessibilityRole="button"
            accessibilityLabel={friendRowActionsLabel(user.name)}
            accessibilityState={{ disabled: busy, busy: pendingAction !== null }}
            android_ripple={{ color: colors.muted, borderless: true }}
            style={({ pressed }) => [
              styles.more,
              { opacity: busy ? 0.5 : pressed && Platform.OS === "ios" ? 0.7 : 1 },
            ]}
          >
            <Ellipsis size={22} color={colors.foreground} strokeWidth={2} />
          </Pressable>
        ) : null}
      </View>

      {done ? (
        <Text
          accessibilityLiveRegion="polite"
          style={[text.sm, font.medium, { color: colors.mutedForeground }]}
        >
          {done}
        </Text>
      ) : null}

      {!done && tab === "incoming" ? (
        <View style={styles.actions}>
          <View style={styles.half}>
            <AppButton
              {...button("accept")}
              label={FRIEND_MESSAGES.ACCEPT_SHORT}
              accessibilityLabel={`${FRIEND_MESSAGES.ACCEPT}: ${user.name}`}
              icon={<UserCheck {...ICON} color={colors.primaryForeground} />}
            />
          </View>
          <View style={styles.half}>
            <AppButton
              {...button("decline")}
              variant="outline"
              label={FRIEND_MESSAGES.DECLINE}
              accessibilityLabel={`${FRIEND_MESSAGES.DECLINE}: ${user.name}`}
            />
          </View>
        </View>
      ) : null}

      {!done && tab === "outgoing" ? (
        <View style={styles.actions}>
          <AppButton
            {...button("cancel")}
            variant="outline"
            label={FRIEND_MESSAGES.CANCEL_REQUEST}
            accessibilityLabel={`${FRIEND_MESSAGES.CANCEL_REQUEST}: ${user.name}`}
            icon={<UserX {...ICON} color={colors.foreground} />}
          />
        </View>
      ) : null}

      {error ? (
        <Text
          accessibilityLiveRegion="polite"
          style={[text.sm, font.medium, { color: colors.destructive }]}
        >
          {error}
        </Text>
      ) : null}
    </GlassPanel>
  );
});

const styles = StyleSheet.create({
  panel: { padding: space[3], gap: space[3] },
  top: { flexDirection: "row", alignItems: "center", gap: space[3] },
  names: { flex: 1, minWidth: 0, gap: 2 },
  more: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  actions: { flexDirection: "row", gap: space[2] },
  /** Chấp nhận, Từ chối chia đôi bề ngang thẻ (vừa một hàng cả trên máy hẹp) */
  half: { flex: 1 },
});
