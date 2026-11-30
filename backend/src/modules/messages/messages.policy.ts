import {
  CONVERSATION_STATUSES,
  type ConversationStatus,
  MESSAGE_POLICIES,
  type MessagePolicy,
} from "@xom-nho/api";

/**
 * Những gì đã biết về một cuộc trò chuyện, nhìn từ phía người đang gọi, lấy từ database. Policy chỉ suy ra từ đây,
 * không gọi database (docs/phan-quyen.md mục "Tin nhắn riêng").
 */
export interface ConversationFacts {
  me: { id: string; status: ConversationStatus; readReceipts: boolean };
  other: {
    id: string;
    status: ConversationStatus;
    /** Đang bị cấm (cấm đã hết hạn thì không tính) */
    banned: boolean;
    readReceipts: boolean;
  };
  /** Hai người đang là bạn */
  friends: boolean;
  /** Có lượt chặn ở bất kỳ chiều nào (không cần biết ai chặn ai) */
  blocked: boolean;
}

/**
 * Quyền nhắn tin. Vai trò không ảnh hưởng, kể cả trưởng xóm. Người không phải thành viên đã bị service trả 404
 * trước khi tới đây; người đang bị cấm đã bị AuthGuard chặn.
 */
export const MessagesPolicy = {
  /**
   * Gửi tin được khi: không có lượt chặn, người kia không bị cấm, người kia chưa từ chối. Mình đã từ chối mà tự gửi
   * thì coi như mở lại (chốt 2026-11-28), nên trạng thái của mình không chặn.
   */
  canSend(facts: ConversationFacts): boolean {
    return (
      !facts.blocked && !facts.other.banned && facts.other.status !== CONVERSATION_STATUSES.DECLINED
    );
  },

  /** Mở cuộc trò chuyện MỚI với một người (chưa có dòng nào): như gửi tin, trừ phần người kia từ chối. */
  canStart(target: { banned: boolean }, blocked: boolean): boolean {
    return !blocked && !target.banned;
  },

  /**
   * Cuộc trò chuyện mới vào hộp nào của người kia: bạn bè, hoặc người kia cho mọi người nhắn thẳng, thì hộp chính;
   * còn lại Tin nhắn chờ.
   */
  initialStatus(otherPolicy: MessagePolicy, friends: boolean): ConversationStatus {
    return friends || otherPolicy === MESSAGE_POLICIES.EVERYONE
      ? CONVERSATION_STATUSES.ACTIVE
      : CONVERSATION_STATUSES.REQUEST;
  },

  /**
   * Trạng thái của người nhận sau khi có tin mới: đang ở Tin nhắn chờ mà hai người đã kết bạn thì sang hộp chính;
   * còn lại giữ nguyên (người kia đổi `messagePolicy` chỉ áp dụng cho cuộc trò chuyện mở sau đó).
   */
  recipientStatusAfterSend(facts: ConversationFacts): ConversationStatus {
    return facts.other.status === CONVERSATION_STATUSES.REQUEST && facts.friends
      ? CONVERSATION_STATUSES.ACTIVE
      : facts.other.status;
  },

  /** Thu hồi: chỉ người gửi, lúc nào cũng được (chốt 2026-11-28). */
  canRecall(userId: string, message: { senderId: string }): boolean {
    return message.senderId === userId;
  },

  /**
   * Báo "đang gõ" cho người kia khi: gửi được tin, và người kia đã để cuộc trò chuyện ở hộp chính. Còn trong Tin
   * nhắn chờ của họ thì không báo (chốt 2026-11-30): người lạ không làm phiền được bằng dấu đang gõ.
   */
  canSignalTyping(facts: ConversationFacts): boolean {
    return MessagesPolicy.canSend(facts) && facts.other.status === CONVERSATION_STATUSES.ACTIVE;
  },

  /** "Đã xem" hai chiều (chốt 2026-11-28): một trong hai người tắt thì không ai thấy của ai. */
  showsReadReceipts(facts: ConversationFacts): boolean {
    return facts.me.readReceipts && facts.other.readReceipts;
  },
};
