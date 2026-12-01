import { createClient } from "@xom-nho/api/api-client";
import { Platform } from "react-native";
import { authClient } from "./auth-client";
import { backendUrl, backendUrlOrInvalid } from "./backend-url";

export const apiUrl = backendUrl;

/**
 * Bản web của app (react-native-web, dùng để tự kiểm tra giao diện) chạy trong trình duyệt: trình duyệt tự giữ
 * cookie phiên, không có expo-secure-store, và không cho gửi header Cookie tự đặt.
 */
const isWeb = Platform.OS === "web";

/**
 * api-client của app. App không có cookie như trình duyệt: lấy cookie phiên plugin Expo đã lưu,
 * gửi bằng header Cookie, và đặt `credentials: "omit"` (tài liệu Better Auth cho Expo). Bản web thì để trình
 * duyệt gửi cookie (`credentials: "include"`).
 */
export const api = createClient({
  baseUrl: backendUrlOrInvalid,
  credentials: isWeb ? "include" : "omit",
  headers: async (): Promise<Record<string, string>> => {
    if (isWeb) return {};
    const cookie = await authClient.getCookie();
    return cookie ? { cookie } : {};
  },
});
