import { useQueryClient } from "@tanstack/react-query";
import { SIGN_OUT_FAILED_MESSAGE } from "@xom-nho/api";
import { LogOut } from "lucide-react-native";
import { useState } from "react";
import { ActivityIndicator, Alert, StyleSheet, Text, View } from "react-native";
import { AppButton } from "@/components/app-button";
import { BackendStatus } from "@/components/backend-status";
import { GlassPanel } from "@/components/glass";
import { TabScreen } from "@/components/tab-screen";
import { ME_QUERY_KEY, useMe } from "@/features/auth";
import { SESSION_COOKIE_QUERY_KEY } from "@/hooks/use-media-source";
import { authClient } from "@/lib/auth-client";
import { font, space, text } from "@/theme";
import { useTheme } from "@/theme/use-theme";

/**
 * Tab Cá nhân. Tạm thời: tên, đăng xuất, trạng thái kết nối backend. Hồ sơ, bài của tôi làm ở đợt Hồ sơ của giai
 * đoạn 6. Đăng xuất xong thì `Stack.Protected` tự đưa về màn chào mừng.
 */
export function MeScreen() {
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
    <TabScreen>
      <GlassPanel style={styles.panel}>
        {isPending ? (
          <ActivityIndicator color={colors.primary} accessibilityLabel="Đang tải hồ sơ" />
        ) : (
          <View style={styles.block}>
            <Text
              accessibilityRole="header"
              style={[text["2xl"], font.bold, { color: colors.foreground }]}
            >
              {me?.name ?? "Cá nhân"}
            </Text>
            {me ? (
              <Text style={[text.base, { color: colors.mutedForeground }]}>@{me.username}</Text>
            ) : null}
          </View>
        )}
        <AppButton
          label="Đăng xuất"
          variant="outline"
          onPress={signOut}
          loading={signingOut}
          icon={<LogOut size={18} color={colors.foreground} strokeWidth={2} />}
        />
      </GlassPanel>
      <GlassPanel style={styles.panel}>
        <BackendStatus />
      </GlassPanel>
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  panel: { padding: space[4], gap: space[4] },
  block: { gap: space[1] },
});
