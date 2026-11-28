import type { MessagePolicy } from "../constants/messaging.js";
import type { Role } from "../constants/roles.js";

/** `GET /api/v1/me`: người đang đăng nhập. Chỉ chính người đó thấy `email`. */
export interface Me {
  id: string;
  name: string;
  email: string;
  username: string | null;
  /** Link ảnh bên ngoài (Google, GitHub). Hiện ảnh bằng `avatarUrl(baseUrl, me)`, đừng dùng thẳng */
  image: string | null;
  /** Ảnh đại diện tự tải lên (`PUT /me/avatar`), ưu tiên hơn `image` */
  avatarId: string | null;
  bio: string | null;
  role: Role;
  createdAt: string;
  /** Ảnh bìa hồ sơ (`PUT /me/cover`). `null`: chưa có, hồ sơ hiện nền mặc định */
  coverId: string | null;
  /** Nơi ở, chữ tự do. `null`: chưa ghi */
  location: string | null;
  /**
   * Có mật khẩu để đăng nhập bằng email (thêm 2026-11-27). `false`: chỉ đăng nhập bằng Google/GitHub, trang cài đặt
   * không hiện form đổi mật khẩu (Better Auth trả `CREDENTIAL_ACCOUNT_NOT_FOUND`)
   */
  hasPassword: boolean;
  /** Ai được nhắn thẳng vào hộp chính (thêm 2026-11-28, giai đoạn 4c) */
  messagePolicy: MessagePolicy;
  /** Gửi và thấy "Đã xem" trong tin nhắn (thêm 2026-11-28, giai đoạn 4c) */
  readReceipts: boolean;
}

/** `GET /api/v1/auth/providers`: cách đăng nhập đang bật, để frontend ẩn nút không dùng được. */
export interface AuthProviders {
  email: true;
  google: boolean;
  github: boolean;
}
