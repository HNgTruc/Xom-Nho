import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { font, radius, space, text } from "@/theme";
import { useTheme } from "@/theme/use-theme";
import { GlassPanel } from "./glass";

/**
 * Khung trống (MASTER mục 7, "Trạng thái màn hình"): biểu tượng trong vòng tròn `accent`, tiêu đề, một câu theo
 * docs/giong-van-va-giao-dien.md, và hành động nếu có.
 */
export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon?: ReactNode;
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  const { colors } = useTheme();

  return (
    <GlassPanel style={styles.panel}>
      {icon ? <View style={[styles.icon, { backgroundColor: colors.accent }]}>{icon}</View> : null}
      <Text
        accessibilityRole="header"
        style={[text.lg, font.semibold, styles.center, { color: colors.foreground }]}
      >
        {title}
      </Text>
      {body ? (
        <Text style={[text.base, styles.center, { color: colors.mutedForeground }]}>{body}</Text>
      ) : null}
      {action}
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
