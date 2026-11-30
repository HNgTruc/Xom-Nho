import type { ListNotificationsQuery } from "../schemas/notification.js";
import type { ApiResponse } from "../types/api-response.js";
import type {
  NotificationItem,
  NotificationsMeta,
  NotificationUnread,
} from "../types/notification.js";
import type { RequestFn } from "./client.js";

export function notificationsApi(request: RequestFn) {
  return {
    /** `GET /notifications`: mới nhất trước; `before` là id thông báo cuối đã có để tải tiếp. */
    list: (query: Partial<ListNotificationsQuery> = {}, signal?: AbortSignal) =>
      request<{ data: NotificationItem[]; meta: NotificationsMeta }>("/notifications", {
        query,
        signal,
      }),

    /** `GET /notifications/unread`: số thông báo chưa đọc (số trên nút chuông). */
    unread: (signal?: AbortSignal) =>
      request<ApiResponse<NotificationUnread>>("/notifications/unread", { signal }),

    /** `PUT /notifications/:id/read`: đánh dấu một thông báo đã đọc. */
    markRead: (id: string) =>
      request<ApiResponse<null>>(`/notifications/${encodeURIComponent(id)}/read`, {
        method: "PUT",
      }),

    /** `PUT /notifications/read`: đánh dấu tất cả đã đọc. */
    markAllRead: () => request<ApiResponse<null>>("/notifications/read", { method: "PUT" }),
  };
}
