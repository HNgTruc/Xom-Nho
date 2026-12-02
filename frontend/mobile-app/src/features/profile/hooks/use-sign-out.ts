import { useQueryClient } from "@tanstack/react-query";
import { SIGN_OUT_FAILED_MESSAGE } from "@xom-nho/api";
import { useState } from "react";
import { Alert } from "react-native";
import { authClient } from "@/lib/auth-client";

/**
 * Đăng xuất có hỏi lại (chốt 2026-12-02: nằm trong nút "…" trên ảnh bìa hồ sơ). Xong thì xóa mọi dữ liệu đã tải
 * của tài khoản này; `Stack.Protected` tự đưa về màn chào mừng. Mất mạng: Better Auth ném lỗi thay vì trả `error`,
 * phiên vẫn còn, báo lỗi để bấm lại.
 */
export function useSignOut() {
  const queryClient = useQueryClient();
  const [signingOut, setSigningOut] = useState(false);

  async function signOut() {
    setSigningOut(true);
    const result = await authClient.signOut().catch(() => null);
    setSigningOut(false);
    if (!result || result.error) {
      Alert.alert(SIGN_OUT_FAILED_MESSAGE);
      return;
    }
    // Hồ sơ, cookie phiên, bài, bình luận đã tải là của tài khoản vừa đăng xuất: không để người đăng nhập sau thấy lại
    queryClient.clear();
  }

  function confirmSignOut() {
    Alert.alert(
      "Đăng xuất khỏi Xóm Nhỏ?",
      "Lần sau bạn đăng nhập lại bằng email hay Google, GitHub nhé.",
      [
        { text: "Ở lại", style: "cancel" },
        { text: "Đăng xuất", style: "destructive", onPress: () => void signOut() },
      ],
    );
  }

  return { signingOut, confirmSignOut };
}
