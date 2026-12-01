/** Nguồn ảnh, video cho `expo-image`, `expo-video`: đường dẫn kèm header gửi theo. */
export interface MediaSource {
  uri: string;
  headers?: Record<string, string>;
}

function originOf(url: string): string | null {
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}

/**
 * Ảnh, video trên backend (`GET /api/v1/files/:id`) chỉ thành viên xem được. Trình duyệt tự gửi cookie, app thì
 * phải gắn header `cookie` vào từng nguồn ảnh. **Chỉ gắn khi đường dẫn đúng là backend**: ảnh đại diện lấy từ
 * Google, GitHub (`user.image`) không bao giờ được nhận cookie phiên.
 */
export function withSessionCookie(
  url: string,
  backendUrl: string,
  cookie: string | null,
): MediaSource {
  const target = originOf(url);
  if (!cookie || !target || target !== originOf(backendUrl)) return { uri: url };
  return { uri: url, headers: { cookie } };
}
