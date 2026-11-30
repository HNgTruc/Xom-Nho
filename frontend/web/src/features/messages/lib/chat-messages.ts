import {
  CHAT_MESSAGES,
  type ConversationItem,
  MESSAGE_MESSAGES,
  type MessageItem,
} from "@xom-nho/api";

/** Thứ tự hiện trong khung chat: cũ trước, mới sau; cùng giờ thì theo id (backend cũng xếp theo `(createdAt, id)`). */
function compare(a: MessageItem, b: MessageItem): number {
  const time = a.createdAt.localeCompare(b.createdAt);
  return time !== 0 ? time : a.id.localeCompare(b.id);
}

/**
 * Gộp tin mới vào danh sách đang có (tải trang cũ hơn, tải bù khi nối lại, `message:new`, tin vừa gửi): không lặp
 * theo id, bản đến sau thay bản cũ (ví dụ tin đã thu hồi), xếp cũ trước.
 */
export function mergeMessages(
  current: readonly MessageItem[],
  incoming: readonly MessageItem[],
): MessageItem[] {
  if (incoming.length === 0) return [...current];
  const byId = new Map(current.map((message) => [message.id, message]));
  for (const message of incoming) byId.set(message.id, message);
  return [...byId.values()].sort(compare);
}

/** Đánh dấu một tin đã thu hồi (`message:deleted`): bỏ chữ, bỏ file, giữ chỗ. */
export function recallMessage(
  current: readonly MessageItem[],
  messageId: string,
  deletedAt = new Date().toISOString(),
): MessageItem[] {
  return current.map((message) =>
    message.id === messageId && !message.deletedAt
      ? { ...message, content: null, media: [], deletedAt }
      : message,
  );
}

/**
 * Tin cuối của mình mà người kia đã xem (để hiện "Đã xem" ngay dưới), chỉ khi đó cũng là tin cuối cùng của mình.
 * `otherLastReadAt` là `null` khi một bên tắt "Đã xem" hoặc người kia chưa đọc.
 */
export function seenMessageId(
  messages: readonly MessageItem[],
  meId: string,
  otherLastReadAt: string | null,
): string | null {
  if (!otherLastReadAt) return null;
  for (let i = messages.length - 1; i >= 0; i--) {
    const message = messages[i];
    if (message?.senderId !== meId) continue;
    return new Date(otherLastReadAt) >= new Date(message.createdAt) ? message.id : null;
  }
  return null;
}

/** Dòng xem trước tin cuối trong danh sách: "Bạn: Chào", "Đã gửi ảnh, video", "Tin nhắn đã thu hồi". */
export function previewText(item: ConversationItem, meId: string): string {
  const last = item.lastMessage;
  if (!last) return CHAT_MESSAGES.START;
  const body = last.deleted
    ? MESSAGE_MESSAGES.RECALLED
    : last.preview || (last.hasMedia ? MESSAGE_MESSAGES.MEDIA_ONLY : "");
  return last.senderId === meId ? `${CHAT_MESSAGES.YOU}: ${body}` : body;
}
