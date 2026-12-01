import { StyleSheet, View } from "react-native";
import { GlassPanel } from "@/components/glass";
import { radius, space } from "@/theme";
import { useTheme } from "@/theme/use-theme";

/**
 * Khung chờ cùng hình dạng thẻ bài (pages/mobile.md, "Danh sách"): hàng tác giả, ba dòng chữ, hàng hành động, để
 * thẻ thật hiện ra không xô bố cục. Đứng yên (không nhấp nháy): không cần tắt khi bật Giảm chuyển động.
 */
export function PostCardSkeleton() {
  const { colors } = useTheme();
  const block = { backgroundColor: colors.muted };

  return (
    <GlassPanel style={styles.card}>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={styles.inner}
      >
        <View style={styles.author}>
          <View style={[styles.avatar, block]} />
          <View style={styles.authorText}>
            <View style={[styles.line, block, { width: "45%" }]} />
            <View style={[styles.lineSmall, block, { width: "30%" }]} />
          </View>
          <View style={[styles.badge, block]} />
        </View>
        <View style={[styles.title, block]} />
        <View style={[styles.line, block]} />
        <View style={[styles.line, block, { width: "70%" }]} />
        <View style={[styles.actions, block]} />
      </View>
    </GlassPanel>
  );
}

const styles = StyleSheet.create({
  card: { padding: space[4] },
  inner: { gap: space[3] },
  author: { flexDirection: "row", alignItems: "center", gap: space[3] },
  avatar: { width: 36, height: 36, borderRadius: radius.full },
  authorText: { flex: 1, gap: space[2] },
  badge: { width: 72, height: 28, borderRadius: radius.full },
  title: { height: 22, width: "80%", borderRadius: radius.sm },
  line: { height: 16, width: "100%", borderRadius: radius.sm },
  lineSmall: { height: 12, borderRadius: radius.sm },
  actions: { height: 36, width: "100%", borderRadius: radius.md, marginTop: space[1] },
});
