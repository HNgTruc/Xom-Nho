import { QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { queryClient } from "@/lib/query-client";
import { useTheme } from "@/theme/use-theme";

// Giữ màn khởi động tới khi biết đã đăng nhập hay chưa, để khách không thấy chớp màn đọc bài
SplashScreen.preventAutoHideAsync().catch(() => {});

/**
 * Chỉ thành viên đọc được (ADR 0007, docs/tinh-nang.md mục 2.0): khách mở bất kỳ màn nào của thành viên (kể cả
 * deep link `xomnho://bai-viet/...`) thì về màn chào mừng; đã đăng nhập mà mở màn của khách thì về trang chủ.
 * Đây chỉ là trải nghiệm: backend vẫn trả 401 cho mọi route đọc dữ liệu của khách.
 */
export default function RootLayout() {
  const { scheme, colors } = useTheme();
  const session = authClient.useSession();
  const signedIn = Boolean(session.data?.user);
  // Chỉ chờ lần đọc phiên đầu tiên; về sau (đăng nhập, làm mới phiên) giữ nguyên Stack, không gỡ màn đang mở
  const [ready, setReady] = useState(false);
  if (!ready && !session.isPending) setReady(true);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  if (!ready) return null;

  return (
    <QueryClientProvider client={queryClient}>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.foreground,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Protected guard={signedIn} redirectTo="/chao-mung">
          <Stack.Screen name="index" options={{ title: "Xóm Nhỏ" }} />
        </Stack.Protected>
        <Stack.Protected guard={!signedIn} redirectTo="/">
          <Stack.Screen name="chao-mung" options={{ headerShown: false }} />
          <Stack.Screen name="(auth)/dang-nhap" options={{ title: "Đăng nhập" }} />
          <Stack.Screen name="(auth)/dang-ky" options={{ title: "Đăng ký" }} />
        </Stack.Protected>
      </Stack>
      <StatusBar style={scheme === "dark" ? "light" : "dark"} />
    </QueryClientProvider>
  );
}
