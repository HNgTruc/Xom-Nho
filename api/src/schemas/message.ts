import { z } from "zod";
import { LIMITS } from "../constants/limits.js";
import { MESSAGE_MESSAGES } from "../constants/messages.js";
import { CONVERSATION_FOLDER_VALUES, CONVERSATION_FOLDERS } from "../constants/messaging.js";
import { pathIdSchema } from "./common.js";
import { paginationQuerySchema } from "./pagination.js";

/** `POST /files?purpose=`: không có thì file cho bài viết; `message` thì file cho tin nhắn (giai đoạn 4c). */
export const uploadFileQuerySchema = z.object({
  purpose: z.enum(["message"], { error: "Loại file tải lên không hợp lệ" }).optional(),
});

export type UploadFileQuery = z.infer<typeof uploadFileQuerySchema>;

/** `GET /conversations?folder=&page=&pageSize=`: mặc định hộp chính, 20 cuộc một trang. */
export const listConversationsQuerySchema = paginationQuerySchema.extend({
  folder: z
    .enum(CONVERSATION_FOLDER_VALUES, { error: "Hộp tin nhắn không hợp lệ" })
    .default(CONVERSATION_FOLDERS.INBOX),
  pageSize: z.coerce
    .number()
    .int()
    .min(1, "Mỗi trang cần ít nhất 1 mục")
    .max(LIMITS.PAGE_SIZE_MAX, `Mỗi trang tối đa ${LIMITS.PAGE_SIZE_MAX} mục`)
    .default(LIMITS.CONVERSATIONS_PAGE_SIZE),
});

export type ListConversationsQuery = z.infer<typeof listConversationsQuerySchema>;

/**
 * `GET /conversations/:id/messages?before=&after=&limit=`: con trỏ là id tin. Không có hoặc `before`: tin cũ hơn,
 * mới nhất trước (30 tin). `after`: tin mới hơn, cũ nhất trước (tải bù sau khi mất kết nối, tối đa 100).
 * Không gửi cả hai cùng lúc.
 */
export const listMessagesQuerySchema = z
  .object({
    before: pathIdSchema.optional(),
    after: pathIdSchema.optional(),
    limit: z.coerce
      .number()
      .int()
      .min(1, "Cần lấy ít nhất 1 tin")
      .max(LIMITS.MESSAGES_PAGE_MAX, `Mỗi lần lấy tối đa ${LIMITS.MESSAGES_PAGE_MAX} tin`)
      .default(LIMITS.MESSAGES_PAGE_SIZE),
  })
  .refine((value) => !(value.before && value.after), {
    path: ["after"],
    message: "Chỉ lấy tin trước hoặc sau một tin, không cả hai",
  });

export type ListMessagesQuery = z.infer<typeof listMessagesQuerySchema>;

/**
 * Gửi tin (`POST /conversations/:id/messages`): chữ thường và/hoặc tối đa 4 file `POST /files?purpose=message`.
 * Chữ chỉ có khoảng trắng coi như không có chữ. Cả hai đều không có: lỗi. Frontend dùng cùng schema cho ô soạn.
 */
export const sendMessageSchema = z
  .object({
    content: z
      .string()
      .trim()
      .max(LIMITS.MESSAGE_MAX, MESSAGE_MESSAGES.TOO_LONG)
      .transform((value) => value || null)
      .nullable()
      .default(null),
    mediaIds: z
      .array(pathIdSchema)
      .max(LIMITS.MESSAGE_MEDIA_MAX, MESSAGE_MESSAGES.TOO_MANY_FILES)
      .refine((ids) => new Set(ids).size === ids.length, "Một file chỉ gửi một lần trong tin")
      .default([]),
  })
  .refine((value) => value.content !== null || value.mediaIds.length > 0, {
    path: ["content"],
    message: MESSAGE_MESSAGES.EMPTY,
  });

export type SendMessageInput = z.infer<typeof sendMessageSchema>;

/** Sự kiện Socket.IO `typing` client gửi lên (docs/api.md mục "Sự kiện thời gian thực"). Sai dạng: server bỏ qua. */
export const typingPayloadSchema = z.object({ conversationId: pathIdSchema });

export type TypingPayload = z.infer<typeof typingPayloadSchema>;
