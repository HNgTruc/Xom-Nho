import { LIMITS, type ConversationItem, type MessageItem, type UserSummary } from "@xom-nho/api";
import type { ConversationListRow, MessageRow } from "./messages.repository.js";

// Map từng trường: thêm cột vào `select` (ví dụ `banned`, `readReceipts`) không tự lọt ra API

export function toUserSummary(row: {
  id: string;
  name: string;
  username: string | null;
  image: string | null;
  avatarId: string | null;
}): UserSummary {
  return {
    id: row.id,
    name: row.name,
    username: row.username,
    image: row.image,
    avatarId: row.avatarId,
  };
}

export function toMessageItem(row: MessageRow): MessageItem {
  return {
    id: row.id,
    conversationId: row.conversationId,
    senderId: row.senderId,
    content: row.deletedAt ? null : row.content,
    media: row.deletedAt
      ? []
      : row.media.map((m) => ({ id: m.id, kind: m.kind, mimeType: m.mimeType })),
    createdAt: row.createdAt.toISOString(),
    deletedAt: row.deletedAt?.toISOString() ?? null,
  };
}

/** Đầu tin cho danh sách: tối đa `MESSAGE_PREVIEW_MAX` ký tự, gộp xuống dòng thành khoảng trắng. */
export function messagePreview(content: string | null): string {
  if (!content) return "";
  const flat = content.replace(/\s+/g, " ").trim();
  return flat.length > LIMITS.MESSAGE_PREVIEW_MAX
    ? `${flat.slice(0, LIMITS.MESSAGE_PREVIEW_MAX - 1)}…`
    : flat;
}

export function toConversationItem(
  row: ConversationListRow,
  viewerId: string,
  unreadCount: number,
): ConversationItem {
  const { conversation } = row;
  const other = conversation.userLow.id === viewerId ? conversation.userHigh : conversation.userLow;
  const last = conversation.messages[0];
  return {
    id: conversation.id,
    other: toUserSummary(other),
    lastMessage: last
      ? {
          preview: last.deletedAt ? "" : messagePreview(last.content),
          senderId: last.senderId,
          createdAt: last.createdAt.toISOString(),
          hasMedia: !last.deletedAt && last._count.media > 0,
          deleted: last.deletedAt !== null,
        }
      : null,
    unreadCount,
    status: row.status,
  };
}
