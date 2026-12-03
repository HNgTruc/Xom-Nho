import {
  BeVietnamPro_400Regular,
  BeVietnamPro_500Medium,
  BeVietnamPro_600SemiBold,
  BeVietnamPro_700Bold,
  useFonts,
} from "@expo-google-fonts/be-vietnam-pro";
import { Lora_400Regular, Lora_400Regular_Italic, Lora_600SemiBold } from "@expo-google-fonts/lora";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { QueryClientProvider } from "@tanstack/react-query";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useMemo, useState } from "react";
import { AppBackdrop } from "@/components/app-backdrop";
import { AccessibilityPrefsProvider } from "@/lib/accessibility-prefs";
import { authClient } from "@/lib/auth-client";
import { queryClient } from "@/lib/query-client";
import { useTheme } from "@/theme/use-theme";

// Giữ màn khởi động tới khi có font và biết đã đăng nhập hay chưa: khách không thấy chớp màn đọc bài, chữ không
// đổi font giữa chừng
SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  return (
    // Cử chỉ chụm để phóng to ảnh (màn xem ảnh to) cần gốc của react-native-gesture-handler
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AccessibilityPrefsProvider>
        <QueryClientProvider client={queryClient}>
          <RootNavigator />
        </QueryClientProvider>
      </AccessibilityPrefsProvider>
    </GestureHandlerRootView>
  );
}

/**
 * Chỉ thành viên đọc được (ADR 0007, docs/tinh-nang.md mục 2.0): khách mở bất kỳ màn nào của thành viên (kể cả
 * deep link `xomnho://bai-viet/...`) thì về màn chào mừng; đã đăng nhập mà mở màn của khách thì về trang chủ.
 * Đây chỉ là trải nghiệm: backend vẫn trả 401 cho mọi route đọc dữ liệu của khách.
 *
 * Ảnh nền (MASTER 2.4, chốt 2026-12-01) đặt một lần ở đây, sau mọi màn; các màn để nền trong suốt.
 */
function RootNavigator() {
  const { scheme, colors } = useTheme();
  // Theme của navigator nền trong suốt: không thì mỗi màn tô màu nền mặc định (#F2F2F2) đè lên ảnh nền
  const navigationTheme = useMemo(() => {
    const base = scheme === "dark" ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        background: "transparent",
        card: colors.card,
        text: colors.foreground,
        border: colors.border,
        primary: colors.primary,
      },
    };
  }, [colors, scheme]);
  const session = authClient.useSession();
  const signedIn = Boolean(session.data?.user);
  // Font lỗi (hiếm) thì vẫn mở app bằng font hệ thống, không kẹt ở màn khởi động
  const [fontsLoaded, fontError] = useFonts({
    BeVietnamPro_400Regular,
    BeVietnamPro_500Medium,
    BeVietnamPro_600SemiBold,
    BeVietnamPro_700Bold,
    // Thân bài viết (chốt 2026-12-01)
    Lora_400Regular,
    Lora_400Regular_Italic,
    Lora_600SemiBold,
  });
  // Chỉ chờ lần đọc phiên đầu tiên; về sau (đăng nhập, làm mới phiên) giữ nguyên Stack, không gỡ màn đang mở
  const [ready, setReady] = useState(false);
  if (!ready && !session.isPending && (fontsLoaded || fontError)) setReady(true);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  if (!ready) return null;

  return (
    <ThemeProvider value={navigationTheme}>
      <AppBackdrop />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: "transparent" },
        }}
      >
        <Stack.Protected guard={signedIn} redirectTo="/chao-mung">
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="bai-viet/[slug]" />
          <Stack.Screen name="sua-bai/[slug]" />
          <Stack.Screen name="u/[username]" />
          <Stack.Screen name="ban-be" />
        </Stack.Protected>
        <Stack.Protected guard={!signedIn} redirectTo="/">
          <Stack.Screen name="chao-mung" />
          <Stack.Screen name="(auth)/dang-nhap" />
          <Stack.Screen name="(auth)/dang-ky" />
        </Stack.Protected>
      </Stack>
      <StatusBar style={scheme === "dark" ? "light" : "dark"} />
    </ThemeProvider>
  );
}
