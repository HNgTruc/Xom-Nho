import type {
  ListConversationsQuery,
  ListMessagesQuery,
  SendMessageInput,
} from "../schemas/message.js";
import type { ApiResponse, PaginatedResponse } from "../types/api-response.js";
import type {
  ConversationDetail,
  ConversationItem,
  MessageItem,
  MessagesMeta,
  UnreadCounts,
} from "../types/message.js";
import type { RequestFn } from "./client.js";

const path = (id: string) => `/conversations/${encodeURIComponent(id)}`;

export function conversationsApi(request: RequestFn) {
  return {
    /** `GET /conversations`: hộp chính (mặc định) hoặc Tin nhắn chờ (`folder: "requests"`), tin mới nhất trước. */
    list: (query: Partial<ListConversationsQuery> = {}, signal?: AbortSignal) =>
      request<PaginatedResponse<ConversationItem>>("/conversations", { query, signal }),

    /** `GET /conversations/unread`: số cuộc trò chuyện có tin chưa đọc ở mỗi hộp. */
    unread: (signal?: AbortSignal) =>
      request<ApiResponse<UnreadCounts>>("/conversations/unread", { signal }),

    /**
     * `PUT /conversations/with/:userId`: mở cuộc trò chuyện với một người (nút Nhắn tin), có rồi thì trả cuộc cũ.
     * Chưa có mà không nhắn được: ApiError 403.
     */
    openWith: (userId: string) =>
      request<ApiResponse<ConversationDetail>>(
        `/conversations/with/${encodeURIComponent(userId)}`,
        {
          method: "PUT",
        },
      ),

    /** `GET /conversations/:id`. Không phải thành viên: ApiError 404. */
    get: (id: string, signal?: AbortSignal) =>
      request<ApiResponse<ConversationDetail>>(path(id), { signal }),

    /**
     * `GET /conversations/:id/messages`: không có con trỏ hoặc `before` thì tin cũ hơn, mới nhất trước; `after` thì
     * tin mới hơn, cũ nhất trước (tải bù sau khi mất kết nối).
     */
    messages: (id: string, query: Partial<ListMessagesQuery> = {}, signal?: AbortSignal) =>
      request<{ data: MessageItem[]; meta: MessagesMeta }>(`${path(id)}/messages`, {
        query,
        signal,
      }),

    /** `POST /conversations/:id/messages`: gửi chữ và/hoặc file. Bị từ chối: ApiError 403; gửi dồn dập: 429. */
    send: (id: string, input: Partial<SendMessageInput>) =>
      request<ApiResponse<MessageItem>>(`${path(id)}/messages`, { method: "POST", body: input }),

    /** `DELETE /conversations/:id/messages/:messageId`: thu hồi tin của mình. Tin của người kia: ApiError 403. */
    recall: (id: string, messageId: string) =>
      request<ApiResponse<MessageItem>>(`${path(id)}/messages/${encodeURIComponent(messageId)}`, {
        method: "DELETE",
      }),

    /** `PUT /conversations/:id/read`: đánh dấu đã đọc tới bây giờ. */
    markRead: (id: string) => request<ApiResponse<null>>(`${path(id)}/read`, { method: "PUT" }),

    /** `POST /conversations/:id/accept`: chấp nhận cuộc trò chuyện trong Tin nhắn chờ. */
    accept: (id: string) =>
      request<ApiResponse<ConversationDetail>>(`${path(id)}/accept`, { method: "POST" }),

    /** `POST /conversations/:id/decline`: từ chối, người kia không gửi tiếp được. */
    decline: (id: string) =>
      request<ApiResponse<ConversationDetail>>(`${path(id)}/decline`, { method: "POST" }),
  };
}
