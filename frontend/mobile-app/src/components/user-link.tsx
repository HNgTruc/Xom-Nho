import { useRouter } from "expo-router";
import type { ReactNode } from "react";
import { type Insets, Platform, Pressable, type StyleProp, type ViewStyle } from "react-native";

/**
 * Vùng bấm mở hồ sơ một người (`u/[username]`, chốt 2026-12-02: avatar, tên tác giả ở màn chi tiết bài và ở bình
 * luận). Người chưa có username (tài khoản cũ): không bấm được, chỉ vẽ nội dung. Nhấn: iOS mờ 0.7, không đổi kích
 * thước. `label` đọc cho trình đọc màn hình; `hiddenFromReader` cho vùng bấm thứ hai của cùng một người (tên cạnh
 * avatar) để trình đọc màn hình không đọc hai lần.
 */
export function UserLink({
  user,
  children,
  style,
  hitSlop,
  hiddenFromReader = false,
}: {
  user: { name: string; username: string | null };
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  hitSlop?: number | Insets;
  hiddenFromReader?: boolean;
}) {
  const router = useRouter();
  const username = user.username;

  return (
    <Pressable
      disabled={!username}
      onPress={() => {
        if (username) router.push({ pathname: "/u/[username]", params: { username } });
      }}
      accessible={!hiddenFromReader}
      accessibilityRole="link"
      accessibilityLabel={`Hồ sơ của ${user.name}`}
      hitSlop={hitSlop}
      style={({ pressed }) => [style, { opacity: pressed && Platform.OS === "ios" ? 0.7 : 1 }]}
    >
      {children}
    </Pressable>
  );
}
