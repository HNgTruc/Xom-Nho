import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { SIGN_OUT_FAILED_MESSAGE } from "@xom-nho/api";
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, View } from "react-native";
import { AppButton } from "@/components/app-button";
import { BackendStatus } from "@/components/backend-status";
import { ME_QUERY_KEY, useMe } from "@/features/auth";
import { SESSION_COOKIE_QUERY_KEY } from "@/hooks/use-media-source";
import { authClient } from "@/lib/auth-client";
import { layout, space, text, weight } from "@/theme";
import { useTheme } from "@/theme/use-theme";

// Màn hình tạm cho thành viên: lời chào, đăng xuất, kết nối backend. Bốn tab chính ở giai đoạn 6 (đợt 6.1).
// Khách không vào được đây (`Stack.Protected` trong `app/_layout.tsx`), họ thấy màn chào mừng.
export default function HomeScreen() {
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const { me, isPending } = useMe();
  const [signingOut, setSigningOut] = useState(false);

  async function signOut() {
    setSigningOut(true);
    // Mất mạng thì Better Auth ném lỗi thay vì trả `error`: phiên vẫn còn, báo lỗi để bấm lại
    const result = await authClient.signOut().catch(() => null);
    setSigningOut(false);
    if (!result || result.error) {
      Alert.alert(SIGN_OUT_FAILED_MESSAGE);
      return;
    }
    queryClient.removeQueries({ queryKey: ME_QUERY_KEY });
    queryClient.removeQueries({ queryKey: SESSION_COOKIE_QUERY_KEY });
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text
        accessibilityRole="header"
        style={[text["2xl"], { color: colors.foreground, fontWeight: weight.bold }]}
      >
        Xóm Nhỏ
      </Text>

      {isPending ? (
        <ActivityIndicator color={colors.primary} accessibilityLabel="Đang kiểm tra đăng nhập" />
      ) : (
        <View style={styles.block}>
          {me && (
            <Text style={[text.base, { color: colors.foreground }]}>
              Chào {me.name}, hôm nay xóm có gì mới nè.
            </Text>
          )}
          <AppButton label="Đăng xuất" variant="outline" onPress={signOut} loading={signingOut} />
        </View>
      )}

      <BackendStatus />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: layout.gutter.phone, gap: space[6] },
  block: { gap: space[3] },
});
