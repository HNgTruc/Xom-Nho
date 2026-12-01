import { useRouter } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import type { ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { GlassBar } from "@/components/glass";
import { LogoMark } from "@/components/logo-mark";
import { RiseIn } from "@/components/rise-in";
import { font, layout, radius, space, text } from "@/theme";
import { useTheme } from "@/theme/use-theme";

/**
 * Khung chung của màn đăng nhập, đăng ký: form trên tấm `glass-bar` bo `radius-2xl` nằm thẳng trên ảnh nền (MASTER
 * 2.4: form đăng nhập là một trong các lớp được làm mờ phía sau). Nút quay lại tròn 44 ở góc trên; vuốt từ mép trái
 * (iOS) hay nút Back (Android) cũng quay lại. Tránh bàn phím, cuộn được khi chữ hệ thống to.
 */
export function AuthScreen({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  const { colors, glass } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.container,
          { paddingTop: insets.top + space[2], paddingBottom: insets.bottom + space[6] },
        ]}
      >
        {router.canGoBack() ? (
          <Pressable
            onPress={() => router.back()}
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
        ) : null}

        <View style={styles.center}>
          <RiseIn>
            <GlassBar radius={radius["2xl"]} style={styles.form}>
              <View style={styles.brand}>
                <View style={[styles.mark, { backgroundColor: colors.primary }]}>
                  <LogoMark size={30} color={colors.primaryForeground} />
                </View>
                <Text style={[text.lg, font.bold, { color: colors.foreground }]}>Xóm Nhỏ</Text>
              </View>
              <View style={styles.heading}>
                <Text
                  accessibilityRole="header"
                  style={[text["2xl"], font.bold, { color: colors.foreground }]}
                >
                  {title}
                </Text>
                <Text style={[text.base, { color: colors.mutedForeground }]}>{subtitle}</Text>
              </View>
              {children}
            </GlassBar>
          </RiseIn>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flexGrow: 1, paddingHorizontal: space[3], gap: space[3] },
  back: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  center: { flexGrow: 1, justifyContent: "center" },
  form: {
    paddingHorizontal: layout.gutter.phone + space[1],
    paddingVertical: space[6],
    gap: space[4],
  },
  brand: { flexDirection: "row", alignItems: "center", gap: space[3] },
  mark: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  heading: { gap: space[1] },
});
