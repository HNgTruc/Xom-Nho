import { z } from "zod";
import { LIMITS } from "../constants/limits.js";
import { MESSAGE_POLICY_VALUES } from "../constants/messaging.js";

const name = z
  .string()
  .trim()
  .min(LIMITS.USER_NAME_MIN, `Tên cần ít nhất ${LIMITS.USER_NAME_MIN} ký tự`)
  .max(LIMITS.USER_NAME_MAX, `Tên tối đa ${LIMITS.USER_NAME_MAX} ký tự`);

const email = z.string().trim().toLowerCase().pipe(z.email("Email chưa đúng định dạng"));

/** Mật khẩu mới (đăng ký, đổi mật khẩu): cùng giới hạn với Better Auth ở backend (`minPasswordLength`). */
const newPassword = z
  .string()
  .min(LIMITS.PASSWORD_MIN, `Mật khẩu cần ít nhất ${LIMITS.PASSWORD_MIN} ký tự`)
  .max(LIMITS.PASSWORD_MAX, `Mật khẩu tối đa ${LIMITS.PASSWORD_MAX} ký tự`);

/** Form đăng ký (web, app). Gửi tới Better Auth `/api/auth/sign-up/email`. */
export const signUpSchema = z.object({
  name,
  email,
  password: newPassword,
});

export type SignUpInput = z.infer<typeof signUpSchema>;

/** Form đăng nhập (web, admin, app). Không kiểm tra độ dài mật khẩu để không lộ quy tắc. */
export const signInSchema = z.object({
  email,
  password: z.string().min(1, "Bạn chưa nhập mật khẩu"),
});

export type SignInInput = z.infer<typeof signInSchema>;

/**
 * Form đổi mật khẩu ở cài đặt (web, app). Gửi `currentPassword`, `newPassword` tới Better Auth
 * `/api/auth/change-password`; `confirmPassword` chỉ kiểm tra ở form. Mật khẩu hiện tại không kiểm tra độ dài
 * (như đăng nhập), chỉ cần có. Lỗi so sánh gắn vào đúng ô để hiện ngay dưới ô đó.
 */
export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Bạn chưa nhập mật khẩu hiện tại"),
    newPassword,
    confirmPassword: z.string().min(1, "Bạn nhập lại mật khẩu mới nhé"),
  })
  .refine((value) => value.newPassword !== value.currentPassword, {
    path: ["newPassword"],
    message: "Mật khẩu mới cần khác mật khẩu hiện tại",
  })
  .refine((value) => value.newPassword === value.confirmPassword, {
    path: ["confirmPassword"],
    message: "Mật khẩu nhập lại chưa khớp",
  });

export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

/** Chỉ nhận http(s), chặn `javascript:` và các scheme lạ khi hiển thị ảnh. */
const httpUrl = z
  .url({ protocol: /^https?$/, error: "Đường dẫn ảnh phải bắt đầu bằng http:// hoặc https://" })
  .max(LIMITS.URL_MAX, `Đường dẫn tối đa ${LIMITS.URL_MAX} ký tự`);

/**
 * Các ô của hồ sơ, đủ cả: form cài đặt dùng (`profileFieldsSchema.pick(...)`), backend dùng qua `updateMeSchema`.
 * Một nguồn quy tắc cho cả hai phía.
 */
export const profileFieldsSchema = z.object({
  name,
  bio: z
    .string()
    .trim()
    .max(LIMITS.USER_BIO_MAX, `Giới thiệu tối đa ${LIMITS.USER_BIO_MAX} ký tự`)
    .transform((value) => value || null)
    .nullable(),
  image: z.union([z.literal("").transform(() => null), httpUrl]).nullable(),
  /** Nơi ở, chữ tự do ("Quận 3, TP.HCM"). Rỗng thì xóa (`null`) */
  location: z
    .string()
    .trim()
    .max(LIMITS.USER_LOCATION_MAX, `Nơi ở tối đa ${LIMITS.USER_LOCATION_MAX} ký tự`)
    .transform((value) => value || null)
    .nullable(),
  /** Ai được nhắn thẳng vào hộp chính (giai đoạn 4c) */
  messagePolicy: z.enum(MESSAGE_POLICY_VALUES, { error: "Lựa chọn tin nhắn không hợp lệ" }),
  /** Gửi và thấy "Đã xem" (giai đoạn 4c) */
  readReceipts: z.boolean({ error: "Lựa chọn Đã xem không hợp lệ" }),
});

/** `PATCH /api/v1/me`: sửa tên, giới thiệu, nơi ở, ảnh đại diện (ảnh qua URL ở giai đoạn đầu), lựa chọn tin nhắn. */
export const updateMeSchema = profileFieldsSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, "Bạn chưa thay đổi gì");

export type UpdateMeInput = z.infer<typeof updateMeSchema>;
