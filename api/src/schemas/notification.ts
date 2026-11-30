import { z } from "zod";
import { LIMITS } from "../constants/limits.js";
import { pathIdSchema } from "./common.js";

/** `GET /notifications?before=&limit=`: mới nhất trước, con trỏ là id thông báo cuối đã có (cuộn xuống tải thêm). */
export const listNotificationsQuerySchema = z.object({
  before: pathIdSchema.optional(),
  limit: z.coerce
    .number()
    .int()
    .min(1, "Cần lấy ít nhất 1 thông báo")
    .max(
      LIMITS.NOTIFICATIONS_PAGE_MAX,
      `Mỗi lần lấy tối đa ${LIMITS.NOTIFICATIONS_PAGE_MAX} thông báo`,
    )
    .default(LIMITS.NOTIFICATIONS_PAGE_SIZE),
});

export type ListNotificationsQuery = z.infer<typeof listNotificationsQuerySchema>;
