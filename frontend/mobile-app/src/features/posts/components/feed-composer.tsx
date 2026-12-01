import { composerPrompt } from "@xom-nho/api";
import { useRouter } from "expo-router";
import { ImagePlus } from "lucide-react-native";
import { Platform, Pressable, StyleSheet, Text } from "react-native";
import { GlassPanel } from "@/components/glass";
import { radius, space, text } from "@/theme";
import { useTheme } from "@/theme/use-theme";

/**
 * Ô tạo bài ở đầu Trang chủ, gọn một hàng (pages/mobile.md, quyết định từ bản demo): viên "Chào {tên}, hôm nay có
 * chuyện gì?" và nút tròn 44 "Đăng ảnh hoặc video", cả hai mở tab Viết.
 */
export function FeedComposer({ name }: { name: string }) {
  const { colors, glass } = useTheme();
  const router = useRouter();
  const openComposer = () => router.navigate("/viet-bai");
  const pressedOpacity = (pressed: boolean) => (pressed && Platform.OS === "ios" ? 0.7 : 1);

  return (
    <GlassPanel style={styles.panel}>
      <Pressable
        onPress={openComposer}
        accessibilityRole="button"
        accessibilityLabel={composerPrompt(name)}
        accessibilityHint="Mở tab Viết"
        style={({ pressed }) => [
          styles.prompt,
          { borderColor: glass.borderHover, opacity: pressedOpacity(pressed) },
        ]}
      >
        <Text numberOfLines={1} style={[text.base, { color: colors.mutedForeground }]}>
          {composerPrompt(name)}
        </Text>
      </Pressable>
      <Pressable
        onPress={openComposer}
        accessibilityRole="button"
        accessibilityLabel="Đăng ảnh hoặc video"
        android_ripple={{ color: colors.muted, borderless: true }}
        style={({ pressed }) => [
          styles.media,
          {
            backgroundColor: glass.button,
            borderColor: glass.borderHover,
            opacity: pressedOpacity(pressed),
          },
        ]}
      >
        <ImagePlus size={20} color={colors.foreground} strokeWidth={2} />
      </Pressable>
    </GlassPanel>
  );
}

const styles = StyleSheet.create({
  panel: { flexDirection: "row", alignItems: "center", gap: space[2], padding: space[2] },
  prompt: {
    flex: 1,
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: space[4],
    borderRadius: radius.full,
    borderWidth: 1,
  },
  media: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
});
