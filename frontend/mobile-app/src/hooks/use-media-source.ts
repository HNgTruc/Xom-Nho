import { useQuery } from "@tanstack/react-query";
import { avatarUrl, fileUrl } from "@xom-nho/api/api-client";
import { useCallback } from "react";
import { Platform } from "react-native";
import { authClient } from "@/lib/auth-client";
import { backendUrlOrInvalid } from "@/lib/backend-url";
import { type MediaSource, withSessionCookie } from "@/lib/media-source";

/** Khóa query của cookie phiên: đăng xuất thì xóa theo khóa này cùng `ME_QUERY_KEY`. */
export const SESSION_COOKIE_QUERY_KEY = ["session-cookie"] as const;

/**
 * Nguồn ảnh, video có kèm cookie phiên (`GET /files/:id` chỉ cho thành viên). Cookie đọc một lần từ
 * expo-secure-store rồi giữ trong TanStack Query; đổi người đăng nhập thì đọc lại.
 *
 * Trả `null` khi cookie chưa đọc xong: màn hình hiện khung xám, không tải ảnh không cookie (sẽ nhận 401).
 *
 *   const source = useMediaSource();
 *   <Image source={source.file(media.id)} />
 */
export function useMediaSource() {
  const session = authClient.useSession();
  const userId = session.data?.user.id;

  const cookie = useQuery({
    queryKey: [...SESSION_COOKIE_QUERY_KEY, userId],
    enabled: Boolean(userId),
    // Bản web: trình duyệt tự gửi cookie cho ảnh, không có expo-secure-store để đọc. Đọc lỗi thì coi như không có
    // cookie (ảnh nhận 401 hiện ô xám), không để query kẹt ở lỗi
    queryFn: async () =>
      Platform.OS === "web" ? null : (await authClient.getCookie().catch(() => "")) || null,
    staleTime: 5 * 60_000,
  });
  const ready = cookie.isSuccess;
  const value = cookie.data ?? null;

  const file = useCallback(
    (id: string): MediaSource | null =>
      ready
        ? withSessionCookie(fileUrl(backendUrlOrInvalid, id), backendUrlOrInvalid, value)
        : null,
    [ready, value],
  );

  /** Ảnh đại diện: ảnh tự tải lên (kèm cookie) hoặc ảnh từ Google, GitHub (không kèm cookie). Không có: `null`. */
  const avatar = useCallback(
    (user: { avatarId: string | null; image: string | null }): MediaSource | null => {
      const url = avatarUrl(backendUrlOrInvalid, user);
      if (!url) return null;
      if (!user.avatarId) return { uri: url };
      return ready ? withSessionCookie(url, backendUrlOrInvalid, value) : null;
    },
    [ready, value],
  );

  return { file, avatar };
}
