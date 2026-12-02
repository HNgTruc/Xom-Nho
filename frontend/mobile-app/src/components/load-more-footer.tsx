import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { font, radius, space, text } from "@/theme";
import { useTheme } from "@/theme/use-theme";

/**
 * Chân danh sách cuộn vô hạn (pages/mobile.md, "Danh sách"): viên "Đang tải thêm…" khi đang tải trang sau, hay
 * "Chưa tải thêm được. Bấm để thử lại." khi tải lỗi. Không có gì để hiện thì trả `null`.
 */
export function LoadMoreFooter({
  loading,
  failed,
  onRetry,
}: {
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
}) {
  const { colors } = useTheme();

  if (loading) {
    return (
      <View style={[styles.footer, { backgroundColor: colors.card }]}>
        <ActivityIndicator size="small" color={colors.primary} />
        <Text style={[text.sm, { color: colors.mutedForeground }]}>Đang tải thêm…</Text>
      </View>
    );
  }
  if (failed) {
    return (
      <Pressable
        onPress={onRetry}
        accessibilityRole="button"
        style={[styles.footer, { backgroundColor: colors.card }]}
      >
        <Text style={[text.sm, font.medium, { color: colors.destructive }]}>
          Chưa tải thêm được. Bấm để thử lại.
        </Text>
      </Pressable>
    );
  }
  return null;
}

const styles = StyleSheet.create({
  footer: {
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: space[2],
    minHeight: 44,
    marginTop: space[3],
    paddingHorizontal: space[4],
    borderRadius: radius.full,
  },
});
