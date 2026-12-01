const BACKEND_PORT = 4000;
const WEB_PORT = 3000;

/** Có biến môi trường thì dùng (bỏ gạch chéo cuối); không thì IP của máy chạy Metro với `port`. */
function resolveUrl(envUrl: string | undefined, hostUri: string | undefined, port: number) {
  if (envUrl?.trim()) return envUrl.trim().replace(/\/+$/, "");

  const host = hostUri?.split(":")[0];
  if (!host) return null;
  return `http://${host}:${port}`;
}

/**
 * Gốc của backend cho app.
 * - Có `EXPO_PUBLIC_API_URL` thì dùng nó.
 * - Không có thì lấy IP của máy đang chạy Metro (`hostUri`, ví dụ "192.168.1.5:8081"), đổi sang cổng 4000:
 *   điện thoại cùng Wi-Fi gọi được backend mà không cần tự điền IP.
 * Điện thoại không gọi được "localhost" của máy tính, nên không bao giờ rơi về localhost.
 */
export function resolveApiUrl(
  envUrl: string | undefined,
  hostUri: string | undefined,
): string | null {
  return resolveUrl(envUrl, hostUri, BACKEND_PORT);
}

/**
 * Gốc của web Xóm Nhỏ, để dựng đường link khi Chia sẻ bài (chốt 2026-12-01: chia sẻ link web, ai cũng mở được).
 * `EXPO_PUBLIC_WEB_URL`, hoặc IP của máy chạy Metro với cổng 3000 khi dev.
 */
export function resolveWebUrl(
  envUrl: string | undefined,
  hostUri: string | undefined,
): string | null {
  return resolveUrl(envUrl, hostUri, WEB_PORT);
}
