import { useRouter } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import { Platform, Pressable, StyleSheet } from "react-native";
import { radius } from "@/theme";
import { useTheme } from "@/theme/use-theme";

/**
 * Nút quay lại tròn 44 (`glass-button`, `ChevronLeft`) cho màn không có header. Không có màn trước (mở thẳng bằng
 * deep link) thì về trang chủ. Vuốt từ mép trái (iOS), nút Back (Android) vẫn chạy như thường.
 */
export function BackButton() {
  const { colors, glass } = useTheme();
  const router = useRouter();

  return (
    <Pressable
      onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
      accessibilityRole="button"
      accessibilityLabel="Quay lại"
      android_ripple={{ color: colors.muted, borderless: true }}
      style={({ pressed }) => [
        styles.back,
        {
          backgroundColor: glass.button,
          borderColor: glass.borderHover,
          opacity: pressed && Platform.OS === "ios" ? 0.7 : 1,
        },
      ]}
    >
      <ChevronLeft size={22} color={colors.foreground} strokeWidth={2} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  back: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
});
