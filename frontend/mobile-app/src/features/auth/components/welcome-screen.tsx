import { WELCOME_MESSAGES } from "@xom-nho/api";
import { useRouter } from "expo-router";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppButton } from "@/components/app-button";
import { layout, radius, space, text, weight } from "@/theme";
import { useTheme } from "@/theme/use-theme";

/**
 * Màn chào mừng cho khách (docs/tinh-nang.md mục 2.0, ADR 0007): khách chỉ thấy màn này, đăng nhập, đăng ký; mọi
 * màn đọc bài bị `Stack.Protected` trong `app/_layout.tsx` chặn. Câu chữ dùng chung với web (`WELCOME_MESSAGES`).
 */
export function WelcomeScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      contentContainerStyle={[
        styles.container,
        { paddingTop: insets.top + space[8], paddingBottom: insets.bottom + space[8] },
      ]}
    >
      <View style={styles.block}>
        <Text style={[text.sm, { color: colors.mutedForeground, fontWeight: weight.semibold }]}>
          {WELCOME_MESSAGES.EYEBROW}
        </Text>
        <Text
          accessibilityRole="header"
          style={[text["3xl"], { color: colors.foreground, fontWeight: weight.bold }]}
        >
          {WELCOME_MESSAGES.TITLE}
        </Text>
        <Text style={[text.base, { color: colors.mutedForeground }]}>{WELCOME_MESSAGES.INTRO}</Text>
      </View>

      <View style={styles.block}>
        <AppButton label={WELCOME_MESSAGES.JOIN} onPress={() => router.push("/dang-ky")} />
        <AppButton
          label={WELCOME_MESSAGES.SIGN_IN}
          variant="outline"
          onPress={() => router.push("/dang-nhap")}
        />
      </View>

      <View style={styles.block}>
        {WELCOME_MESSAGES.POINTS.map((point) => (
          <View
            key={point.TITLE}
            style={[styles.point, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <Text style={[text.base, { color: colors.foreground, fontWeight: weight.semibold }]}>
              {point.TITLE}
            </Text>
            <Text style={[text.sm, { color: colors.mutedForeground }]}>{point.TEXT}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: layout.gutter.phone, gap: space[8] },
  block: { gap: space[3] },
  point: { gap: space[1], padding: space[4], borderRadius: radius.lg, borderWidth: 1 },
});
