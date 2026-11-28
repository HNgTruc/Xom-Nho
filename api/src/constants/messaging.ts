/**
 * Ai được nhắn thẳng vào hộp chính của một người (`user.messagePolicy`, docs/co-so-du-lieu.md mục tin nhắn).
 * `FRIENDS`: người chưa kết bạn nhắn thì vào Tin nhắn chờ.
 */
export const MESSAGE_POLICIES = {
  EVERYONE: "EVERYONE",
  FRIENDS: "FRIENDS",
} as const;

export type MessagePolicy = (typeof MESSAGE_POLICIES)[keyof typeof MESSAGE_POLICIES];

export const MESSAGE_POLICY_VALUES = Object.values(MESSAGE_POLICIES) as [
  MessagePolicy,
  ...MessagePolicy[],
];

/**
 * Cuộc trò chuyện nằm ở đâu với một thành viên (`conversation_member.status`): hộp chính, Tin nhắn chờ, hay đã
 * từ chối (ẩn khỏi cả hai hộp của người đó, bên kia không gửi tiếp được).
 */
export const CONVERSATION_STATUSES = {
  ACTIVE: "ACTIVE",
  REQUEST: "REQUEST",
  DECLINED: "DECLINED",
} as const;

export type ConversationStatus = (typeof CONVERSATION_STATUSES)[keyof typeof CONVERSATION_STATUSES];

/** `GET /conversations?folder=`: hộp chính hay Tin nhắn chờ. */
export const CONVERSATION_FOLDERS = {
  INBOX: "inbox",
  REQUESTS: "requests",
} as const;

export type ConversationFolder = (typeof CONVERSATION_FOLDERS)[keyof typeof CONVERSATION_FOLDERS];

export const CONVERSATION_FOLDER_VALUES = Object.values(CONVERSATION_FOLDERS) as [
  ConversationFolder,
  ...ConversationFolder[],
];
