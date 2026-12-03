import type { ReactNode } from "react";
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { font, radius, space, text } from "@/theme";
import { useTheme } from "@/theme/use-theme";

type Props = {
  label: string;
  onPress: () => void;
  variant?: "primary" | "outline";
  loading?: boolean;
  disabled?: boolean;
  /** Biểu tượng Lucide trước chữ (trang trí: nhãn của nút đã là chữ) */
  icon?: ReactNode;
  /** Nhãn đọc cho trình đọc màn hình khi chữ trên nút là bản rút gọn ("Chấp nhận" → "Chấp nhận kết bạn") */
  accessibilityLabel?: string;
};

/**
 * Nút viên thuốc cao 48 (≥ 44pt). Nút chính `glass-primary`, nút viền `glass-button` (MASTER mục 7 "Nút"). Nhấn:
 * Android gợn sóng, iOS mờ còn 0.7, không đổi kích thước. Đang gửi thì khóa, hiện vòng quay, giữ nguyên bề rộng.
 */
export function AppButton({
  label,
  onPress,
  variant = "primary",
  loading = false,
  disabled = false,
  icon,
  accessibilityLabel,
}: Props) {
  const { colors, glass } = useTheme();
  const primary = variant === "primary";
  const inactive = disabled || loading;
  const fg = primary ? colors.primaryForeground : colors.foreground;

  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: inactive, busy: loading }}
      android_ripple={{ color: primary ? colors.mutedForeground : colors.muted, borderless: false }}
      style={({ pressed }) => [
        styles.button,
        primary
          ? { backgroundColor: glass.primary }
          : { borderWidth: 1, borderColor: glass.borderHover, backgroundColor: glass.button },
        { opacity: inactive ? 0.5 : pressed && Platform.OS === "ios" ? 0.7 : 1 },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={styles.content}>
          {icon}
          <Text style={[text.base, font.semibold, { color: fg }]}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: space[6],
    overflow: "hidden",
  },
  content: { flexDirection: "row", alignItems: "center", gap: space[2] },
});
