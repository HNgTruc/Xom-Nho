import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Token nối Socket.IO (chốt 2026-11-30): `<payload base64url>.<chữ ký base64url>`, payload `{ sub, exp }` (giây).
 * Ký HMAC-SHA256 bằng khóa suy từ `BETTER_AUTH_SECRET` kèm nhãn riêng, nên token này không dùng được ở chỗ khác
 * của Better Auth và ngược lại. Token chỉ chứng minh "người này vừa có phiên hợp lệ"; gateway vẫn đọc lại database
 * để từ chối người bị cấm.
 */
export interface RealtimeTokenPayload {
  /** Id người dùng */
  sub: string;
  /** Hết hạn, giây kể từ 1970 */
  exp: number;
}

const KEY_LABEL = "xom-nho:realtime-token:v1";

function signingKey(secret: string): Buffer {
  return createHmac("sha256", secret).update(KEY_LABEL).digest();
}

function signature(secret: string, encodedPayload: string): Buffer {
  return createHmac("sha256", signingKey(secret)).update(encodedPayload).digest();
}

export function signRealtimeToken(secret: string, payload: RealtimeTokenPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${encoded}.${signature(secret, encoded).toString("base64url")}`;
}

/** Id người dùng khi token đúng chữ ký và chưa hết hạn; còn lại `null` (không phân biệt lý do). */
export function verifyRealtimeToken(
  secret: string,
  token: unknown,
  nowSeconds = Math.floor(Date.now() / 1000),
): string | null {
  if (typeof token !== "string" || token.length > 512) return null;
  const [encoded, sig, ...rest] = token.split(".");
  if (!encoded || !sig || rest.length > 0) return null;

  const expected = signature(secret, encoded);
  const given = Buffer.from(sig, "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;

  try {
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as unknown;
    if (
      typeof payload !== "object" ||
      payload === null ||
      typeof (payload as RealtimeTokenPayload).sub !== "string" ||
      typeof (payload as RealtimeTokenPayload).exp !== "number"
    ) {
      return null;
    }
    const { sub, exp } = payload as RealtimeTokenPayload;
    return exp > nowSeconds && sub.length > 0 ? sub : null;
  } catch {
    return null;
  }
}
