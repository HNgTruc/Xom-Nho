import { CloudOff } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";
import { font, radius, space, text } from "@/theme";
import { useTheme } from "@/theme/use-theme";
import { AppButton } from "./app-button";
import { GlassPanel } from "./glass";

/** Khung lỗi (MASTER mục 7, "Trạng thái màn hình"): câu tiếng Việt theo giọng văn của xóm và nút "Thử lại". */
export function ErrorState({
  message,
  onRetry,
  retrying = false,
}: {
  message: string;
  onRetry: () => void;
  retrying?: boolean;
}) {
  const { colors } = useTheme();

  return (
    <GlassPanel style={styles.panel}>
      <View style={[styles.icon, { backgroundColor: colors.muted }]}>
        <CloudOff size={22} color={colors.foreground} strokeWidth={2} />
      </View>
      <Text
        accessibilityRole="alert"
        style={[text.base, font.medium, styles.center, { color: colors.foreground }]}
      >
        {message}
      </Text>
      <AppButton label="Thử lại" variant="outline" onPress={onRetry} loading={retrying} />
    </GlassPanel>
  );
}

const styles = StyleSheet.create({
  panel: { alignItems: "center", gap: space[3], padding: space[6] },
  icon: {
    width: 48,
    height: 48,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  center: { textAlign: "center" },
});
