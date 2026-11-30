import { Inject, Injectable } from "@nestjs/common";
import {
  CONVERSATION_FOLDERS,
  CONVERSATION_STATUSES,
  type ConversationDetail,
  type ConversationItem,
  FILE_MESSAGES,
  type ListConversationsQuery,
  type ListMessagesQuery,
  MESSAGE_MESSAGES,
  type MessageItem,
  type MessagesMeta,
  pathIdSchema,
  REALTIME_TIMING,
  type SendMessageInput,
  type UnreadCounts,
} from "@xom-nho/api";
import { AppException } from "../../common/exceptions/app-exception.js";
import { paginate, type Paginated } from "../../common/types/paginated.js";
import type { SessionUser } from "../../common/types/session-user.js";
import { orderUserPair } from "../../common/utils/user-pair.js";
import { isBanned } from "../../infrastructure/auth/session-user.js";
import { RateLimiter } from "../../infrastructure/rate-limit/rate-limiter.js";
import { FilesService } from "../files/files.service.js";
import { FriendsService } from "../friends/friends.service.js";
import { MESSAGE_EVENTS, type MessageEvents } from "./message-events.js";
import { toConversationItem, toMessageItem, toUserSummary } from "./messages.mapper.js";
import { type ConversationFacts, MessagesPolicy } from "./messages.policy.js";
import {
  type ConversationRow,
  type MessageCursor,
  MessagesRepository,
  type PersonRow,
} from "./messages.repository.js";

/** 20 tin mỗi 30 giây mỗi người (docs/api.md mục "Giới hạn tần suất"): chat nhanh vẫn thoải mái, chặn script. */
const SEND_RATE = { limit: 20, windowMs: 30 * 1000, message: MESSAGE_MESSAGES.RATE_LIMITED };
/** `typing` tối đa 1 lần / 2 giây / người / cuộc trò chuyện; quá thì bỏ qua (câu báo không bao giờ tới client). */
const TYPING_RATE = { limit: 1, windowMs: REALTIME_TIMING.TYPING_THROTTLE_MS, message: "" };

/** Danh sách tin có con trỏ: `ResponseInterceptor` đổi thành `{ data: items, meta }` như danh sách phân trang. */
export interface MessagesPage {
  items: MessageItem[];
  meta: MessagesMeta;
}

/**
 * Tin nhắn riêng (docs/tinh-nang.md mục 5, docs/api.md mục "Tin nhắn riêng", ADR 0006). Mỗi cặp người một cuộc trò
 * chuyện, khóa dựng bằng `orderUserPair`. Người ngoài cuộc trò chuyện, kể cả trưởng xóm, nhận 404. Sau mỗi thao tác
 * ghi thì phát sự kiện qua `MessageEvents` (gateway Socket.IO ở bước 4).
 */
@Injectable()
export class MessagesService {
  constructor(
    private readonly messagesRepository: MessagesRepository,
    private readonly friendsService: FriendsService,
    private readonly filesService: FilesService,
    private readonly rateLimiter: RateLimiter,
    @Inject(MESSAGE_EVENTS) private readonly events: MessageEvents,
  ) {}

  /** Hộp chính hoặc Tin nhắn chờ, chỉ cuộc đã có tin, tin mới nhất trước, kèm số tin chưa đọc từng cuộc. */
  async list(
    user: SessionUser,
    query: ListConversationsQuery,
  ): Promise<Paginated<ConversationItem>> {
    const { page, pageSize, folder } = query;
    const status =
      folder === CONVERSATION_FOLDERS.REQUESTS
        ? CONVERSATION_STATUSES.REQUEST
        : CONVERSATION_STATUSES.ACTIVE;
    const [rows, total] = await this.messagesRepository.listForUser(user.id, status, {
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
    const unread = await this.messagesRepository.unreadByConversation(
      user.id,
      rows.map((row) => row.conversation.id),
    );
    const items = rows.map((row) =>
      toConversationItem(row, user.id, unread.get(row.conversation.id) ?? 0),
    );
    return paginate(items, total, page, pageSize);
  }

  /** Số cuộc trò chuyện có tin chưa đọc ở mỗi hộp (số trên nút Tin nhắn ở header là `inbox`). */
  unread(user: SessionUser): Promise<UnreadCounts> {
    return this.messagesRepository.unreadCounts(user.id);
  }

  /**
   * Mở cuộc trò chuyện với một người (nút Nhắn tin). Có rồi thì trả cuộc cũ; mình đã từ chối thì mở lại (chốt
   * 2026-11-28). Chưa có thì tạo, người kia vào hộp chính hay Tin nhắn chờ theo `messagePolicy` của họ; không nhắn
   * được (chặn, người kia bị cấm) thì FORBIDDEN với câu chung.
   */
  async openWith(user: SessionUser, userId: string): Promise<ConversationDetail> {
    if (!pathIdSchema.safeParse(userId).success) {
      throw new AppException("NOT_FOUND", MESSAGE_MESSAGES.USER_NOT_FOUND);
    }
    if (userId === user.id) throw new AppException("VALIDATION_ERROR", MESSAGE_MESSAGES.SELF);
    const target = await this.messagesRepository.findPerson(userId);
    if (!target) throw new AppException("NOT_FOUND", MESSAGE_MESSAGES.USER_NOT_FOUND);

    const pair = orderUserPair(user.id, target.id);
    const existing = await this.messagesRepository.findByPair(pair);
    if (existing) {
      const facts = await this.facts(user, existing);
      if (facts.me.status === CONVERSATION_STATUSES.DECLINED) {
        await this.messagesRepository.setStatus(existing.id, user.id, CONVERSATION_STATUSES.ACTIVE);
        facts.me.status = CONVERSATION_STATUSES.ACTIVE;
      }
      return this.detail(existing, facts);
    }

    const { friends, blocked } = await this.friendsService.pairFacts(user.id, target.id);
    if (!MessagesPolicy.canStart({ banned: isBanned(target) }, blocked)) {
      throw new AppException("FORBIDDEN", MESSAGE_MESSAGES.CANNOT_SEND);
    }
    const created = await this.messagesRepository.create(pair, [
      { userId: user.id, status: CONVERSATION_STATUSES.ACTIVE },
      { userId: target.id, status: MessagesPolicy.initialStatus(target.messagePolicy, friends) },
    ]);
    return this.detail(created, await this.facts(user, created));
  }

  async get(user: SessionUser, conversationId: string): Promise<ConversationDetail> {
    const conversation = await this.findForMember(user, conversationId);
    return this.detail(conversation, await this.facts(user, conversation));
  }

  /**
   * Tin theo con trỏ. Không có con trỏ hoặc `before`: cũ hơn, mới nhất trước. `after`: mới hơn, cũ nhất trước (tải
   * bù sau khi mất kết nối). Con trỏ không thuộc cuộc trò chuyện này: NOT_FOUND.
   */
  async messages(
    user: SessionUser,
    conversationId: string,
    query: ListMessagesQuery,
  ): Promise<MessagesPage> {
    const conversation = await this.findForMember(user, conversationId);
    const direction = query.after ? "after" : "before";
    const cursorId = query.after ?? query.before;
    let cursor: MessageCursor | null = null;
    if (cursorId) {
      const found = await this.messagesRepository.findMessage(conversation.id, cursorId);
      if (!found) throw new AppException("NOT_FOUND", MESSAGE_MESSAGES.MESSAGE_NOT_FOUND);
      cursor = { createdAt: found.createdAt, id: found.id };
    }
    const rows = await this.messagesRepository.listMessages(
      conversation.id,
      direction,
      cursor,
      query.limit + 1,
    );
    const hasMore = rows.length > query.limit;
    return { items: rows.slice(0, query.limit).map(toMessageItem), meta: { hasMore } };
  }

  /**
   * Gửi tin: kiểm tra quyền (chặn, người kia bị cấm hay đã từ chối thì FORBIDDEN, câu chung), giới hạn tần suất, rồi
   * ghi trong một transaction. Gửi là đã xem tới tin này; trả lời Tin nhắn chờ là chấp nhận, gửi sau khi từ chối là
   * mở lại (chốt 2026-11-28). File không gắn được (không phải của mình, đã gửi, sai loại): VALIDATION_ERROR.
   */
  async send(
    user: SessionUser,
    conversationId: string,
    input: SendMessageInput,
  ): Promise<MessageItem> {
    const conversation = await this.findForMember(user, conversationId);
    const facts = await this.facts(user, conversation);
    if (!MessagesPolicy.canSend(facts)) {
      throw new AppException("FORBIDDEN", MESSAGE_MESSAGES.CANNOT_SEND);
    }
    this.rateLimiter.consume(`message:${user.id}`, SEND_RATE);

    const row = await this.messagesRepository.createMessage({
      conversationId: conversation.id,
      senderId: user.id,
      recipientId: facts.other.id,
      content: input.content,
      mediaIds: input.mediaIds,
      senderStatus: CONVERSATION_STATUSES.ACTIVE,
      recipientStatus: MessagesPolicy.recipientStatusAfterSend(facts),
      now: new Date(),
    });
    if (!row) {
      throw new AppException("VALIDATION_ERROR", FILE_MESSAGES.NOT_ATTACHABLE, {
        mediaIds: FILE_MESSAGES.NOT_ATTACHABLE,
      });
    }
    const message = toMessageItem(row);
    this.events.messageCreated([user.id, facts.other.id], {
      conversationId: conversation.id,
      message,
    });
    return message;
  }

  /**
   * Thu hồi tin của mình (lúc nào cũng được): xóa chữ và file, giữ chỗ "Tin nhắn đã thu hồi". Tin của người kia:
   * FORBIDDEN. Thu hồi lặp lại: trả tin như cũ, không lỗi. Chặn hay bị cấm vẫn thu hồi được tin của chính mình.
   */
  async recall(user: SessionUser, conversationId: string, messageId: string): Promise<MessageItem> {
    const conversation = await this.findForMember(user, conversationId);
    if (!pathIdSchema.safeParse(messageId).success) {
      throw new AppException("NOT_FOUND", MESSAGE_MESSAGES.MESSAGE_NOT_FOUND);
    }
    const found = await this.messagesRepository.findMessage(conversation.id, messageId);
    if (!found) throw new AppException("NOT_FOUND", MESSAGE_MESSAGES.MESSAGE_NOT_FOUND);
    if (!MessagesPolicy.canRecall(user.id, found)) {
      throw new AppException("FORBIDDEN", MESSAGE_MESSAGES.NOT_OWN);
    }

    const { message, storageKeys } = await this.messagesRepository.recall(
      found.id,
      found.deletedAt ?? new Date(),
    );
    await this.filesService.removeStoredFiles(storageKeys);
    if (!found.deletedAt) {
      this.events.messageDeleted(memberIds(conversation), {
        conversationId: conversation.id,
        messageId: found.id,
      });
    }
    return toMessageItem(message);
  }

  /** Đánh dấu đã đọc tới bây giờ. Báo cho người kia chỉ khi cả hai đều bật "Đã xem". */
  async markRead(user: SessionUser, conversationId: string): Promise<null> {
    const conversation = await this.findForMember(user, conversationId);
    const facts = await this.facts(user, conversation);
    const readAt = new Date();
    await this.messagesRepository.markRead(conversation.id, user.id, readAt);
    if (MessagesPolicy.showsReadReceipts(facts)) {
      this.events.messageRead([facts.other.id], {
        conversationId: conversation.id,
        userId: user.id,
        readAt: readAt.toISOString(),
      });
    }
    return null;
  }

  /**
   * "Đang gõ" từ socket (không qua REST): báo cho người kia nếu policy cho phép. Không phải thành viên, không báo
   * được, hay gửi dày quá thì bỏ qua lặng lẽ. Trả `true` khi đã phát.
   */
  async typing(userId: string, conversationId: string): Promise<boolean> {
    if (!pathIdSchema.safeParse(conversationId).success) return false;
    const conversation = await this.messagesRepository.findForMember(conversationId, userId);
    if (!conversation) return false;
    const facts = await this.facts({ id: userId }, conversation);
    if (!MessagesPolicy.canSignalTyping(facts)) return false;
    try {
      this.rateLimiter.consume(`typing:${userId}:${conversation.id}`, TYPING_RATE);
    } catch {
      return false;
    }
    this.events.typing([facts.other.id], { conversationId: conversation.id, userId });
    return true;
  }

  /** Chấp nhận (Tin nhắn chờ sang hộp chính). Đã ở hộp chính thì giữ nguyên; đã từ chối thì mở lại. */
  async accept(user: SessionUser, conversationId: string): Promise<ConversationDetail> {
    const conversation = await this.findForMember(user, conversationId);
    const facts = await this.facts(user, conversation);
    if (facts.me.status !== CONVERSATION_STATUSES.ACTIVE) {
      await this.messagesRepository.setStatus(
        conversation.id,
        user.id,
        CONVERSATION_STATUSES.ACTIVE,
      );
      facts.me.status = CONVERSATION_STATUSES.ACTIVE;
    }
    return this.detail(conversation, facts);
  }

  /**
   * Từ chối cuộc trò chuyện trong Tin nhắn chờ: ẩn khỏi cả hai hộp của mình, người kia không gửi tiếp được. Chỉ từ
   * chối được khi đang ở Tin nhắn chờ (từ chối lặp lại không lỗi); cuộc ở hộp chính: VALIDATION_ERROR.
   */
  async decline(user: SessionUser, conversationId: string): Promise<ConversationDetail> {
    const conversation = await this.findForMember(user, conversationId);
    const facts = await this.facts(user, conversation);
    if (facts.me.status === CONVERSATION_STATUSES.ACTIVE) {
      throw new AppException("VALIDATION_ERROR", MESSAGE_MESSAGES.NOT_REQUEST);
    }
    if (facts.me.status === CONVERSATION_STATUSES.REQUEST) {
      await this.messagesRepository.setStatus(
        conversation.id,
        user.id,
        CONVERSATION_STATUSES.DECLINED,
      );
      facts.me.status = CONVERSATION_STATUSES.DECLINED;
    }
    return this.detail(conversation, facts);
  }

  /** Id sai dạng, không có, hay không phải thành viên: cùng một NOT_FOUND (không lộ cuộc trò chuyện có tồn tại). */
  private async findForMember(user: SessionUser, conversationId: string): Promise<ConversationRow> {
    if (!pathIdSchema.safeParse(conversationId).success) {
      throw new AppException("NOT_FOUND", MESSAGE_MESSAGES.NOT_FOUND);
    }
    const conversation = await this.messagesRepository.findForMember(conversationId, user.id);
    if (!conversation) throw new AppException("NOT_FOUND", MESSAGE_MESSAGES.NOT_FOUND);
    return conversation;
  }

  /** Mọi điều policy cần: trạng thái hai bên, người kia bị cấm, bạn bè, chặn, lựa chọn "Đã xem". */
  private async facts(
    user: Pick<SessionUser, "id">,
    conversation: ConversationRow,
  ): Promise<ConversationFacts> {
    const { me, other } = people(conversation, user.id);
    const member = (userId: string) => {
      const row = conversation.members.find((m) => m.userId === userId);
      // Mỗi cuộc trò chuyện luôn tạo cùng hai dòng thành viên; thiếu là dữ liệu hỏng
      if (!row)
        throw new Error(`Thiếu thành viên ${userId} của cuộc trò chuyện ${conversation.id}`);
      return row;
    };
    const { friends, blocked } = await this.friendsService.pairFacts(me.id, other.id);
    return {
      me: { id: me.id, status: member(me.id).status, readReceipts: me.readReceipts },
      other: {
        id: other.id,
        status: member(other.id).status,
        banned: isBanned(other),
        readReceipts: other.readReceipts,
      },
      friends,
      blocked,
    };
  }

  private detail(conversation: ConversationRow, facts: ConversationFacts): ConversationDetail {
    const { other } = people(conversation, facts.me.id);
    const otherMember = conversation.members.find((m) => m.userId === other.id);
    const readAt = MessagesPolicy.showsReadReceipts(facts) ? otherMember?.lastReadAt : null;
    return {
      id: conversation.id,
      other: toUserSummary(other),
      status: facts.me.status,
      canSend: MessagesPolicy.canSend(facts),
      otherLastReadAt: readAt?.toISOString() ?? null,
    };
  }
}

function people(
  conversation: ConversationRow,
  viewerId: string,
): { me: PersonRow; other: PersonRow } {
  return conversation.userLow.id === viewerId
    ? { me: conversation.userLow, other: conversation.userHigh }
    : { me: conversation.userHigh, other: conversation.userLow };
}

function memberIds(conversation: ConversationRow): string[] {
  return conversation.members.map((member) => member.userId);
}
