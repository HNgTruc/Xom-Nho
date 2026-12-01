import { WELCOME_MESSAGES } from "@xom-nho/api";
import { useRouter } from "expo-router";
import { BookOpen, MessagesSquare, PenLine } from "lucide-react-native";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppButton } from "@/components/app-button";
import { GlassPanel } from "@/components/glass";
import { LogoMark } from "@/components/logo-mark";
import { RiseIn } from "@/components/rise-in";
import { font, layout, radius, space, text } from "@/theme";
import { useTheme } from "@/theme/use-theme";

// Cùng biểu tượng với trang chào mừng của web (features/auth/components/welcome-view.tsx)
const POINT_ICONS = [BookOpen, PenLine, MessagesSquare] as const;

/**
 * Màn chào mừng cho khách (docs/tinh-nang.md mục 2.0, ADR 0007; bố cục theo MASTER mục 8 "Trang chào mừng"): tấm
 * `glass-strong` lớn (viên nhãn `accent`, tiêu đề, giới thiệu, nút Tham gia xóm và Đăng nhập xếp dọc), dưới là ba
 * tấm `glass` (biểu tượng trong vòng tròn `accent`, tiêu đề, một câu). Hiện ra lần lượt: tấm lớn bậc 0, ba tấm nhỏ
 * bậc 1 đến 3. Câu chữ dùng chung với web (`WELCOME_MESSAGES`).
 */
export function WelcomeScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      contentContainerStyle={[
        styles.container,
        { paddingTop: insets.top + space[6], paddingBottom: insets.bottom + space[6] },
      ]}
    >
      <RiseIn>
        <GlassPanel strength="strong" radius={radius["2xl"]} style={styles.hero}>
          <View style={styles.brand}>
            <LogoMark color={colors.foreground} />
            <Text style={[text.lg, font.bold, { color: colors.foreground }]}>Xóm Nhỏ</Text>
          </View>
          <View style={[styles.eyebrow, { backgroundColor: colors.accent }]}>
            <Text style={[text.sm, font.semibold, { color: colors.accentForeground }]}>
              {WELCOME_MESSAGES.EYEBROW}
            </Text>
          </View>
          <Text
            accessibilityRole="header"
            style={[text["3xl"], font.bold, { color: colors.foreground }]}
          >
            {WELCOME_MESSAGES.TITLE}
          </Text>
          <Text style={[text.base, { color: colors.mutedForeground }]}>
            {WELCOME_MESSAGES.INTRO}
          </Text>
          <View style={styles.actions}>
            <AppButton label={WELCOME_MESSAGES.JOIN} onPress={() => router.push("/dang-ky")} />
            <AppButton
              label={WELCOME_MESSAGES.SIGN_IN}
              variant="outline"
              onPress={() => router.push("/dang-nhap")}
            />
          </View>
        </GlassPanel>
      </RiseIn>

      {WELCOME_MESSAGES.POINTS.map((point, index) => {
        const Icon = POINT_ICONS[index] ?? BookOpen;
        return (
          <RiseIn key={point.TITLE} step={index + 1}>
            <GlassPanel style={styles.point}>
              <View style={[styles.pointIcon, { backgroundColor: colors.accent }]}>
                <Icon size={20} color={colors.accentForeground} strokeWidth={2} />
              </View>
              <View style={styles.pointText}>
                <Text style={[text.lg, font.semibold, { color: colors.foreground }]}>
                  {point.TITLE}
                </Text>
                <Text style={[text.sm, { color: colors.mutedForeground }]}>{point.TEXT}</Text>
              </View>
            </GlassPanel>
          </RiseIn>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: layout.gutter.phone, gap: space[3] },
  hero: { padding: space[6], gap: space[4] },
  brand: { flexDirection: "row", alignItems: "center", gap: space[2] },
  eyebrow: {
    alignSelf: "flex-start",
    borderRadius: radius.full,
    paddingHorizontal: space[3],
    paddingVertical: space[1],
  },
  actions: { gap: space[3], marginTop: space[2] },
  point: { flexDirection: "row", alignItems: "flex-start", gap: space[3], padding: space[4] },
  pointIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  pointText: { flex: 1, gap: space[1] },
});
