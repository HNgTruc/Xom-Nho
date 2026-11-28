import { Injectable } from "@nestjs/common";
import type { ConversationStatus } from "@xom-nho/api";
import { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../infrastructure/database/prisma.service.js";

/** Khóa một cặp trong bảng `conversation`, luôn dựng bằng `orderUserPair`. */
export interface ConversationPair {
  userLowId: string;
  userHighId: string;
}

/** Một người trong cuộc trò chuyện: như `UserSummary`, thêm phần service cần để quyết định (không có `email`). */
const personSelect = {
  id: true,
  name: true,
  username: true,
  image: true,
  avatarId: true,
  banned: true,
  banExpires: true,
  messagePolicy: true,
  readReceipts: true,
} satisfies Prisma.UserSelect;

export type PersonRow = Prisma.UserGetPayload<{ select: typeof personSelect }>;

const summarySelect = {
  id: true,
  name: true,
  username: true,
  image: true,
  avatarId: true,
} satisfies Prisma.UserSelect;

const conversationSelect = {
  id: true,
  userLow: { select: personSelect },
  userHigh: { select: personSelect },
  members: { select: { userId: true, status: true, lastReadAt: true } },
} satisfies Prisma.ConversationSelect;

export type ConversationRow = Prisma.ConversationGetPayload<{ select: typeof conversationSelect }>;

const messageSelect = {
  id: true,
  conversationId: true,
  senderId: true,
  content: true,
  createdAt: true,
  deletedAt: true,
  media: { orderBy: { position: "asc" }, select: { id: true, kind: true, mimeType: true } },
} satisfies Prisma.MessageSelect;

export type MessageRow = Prisma.MessageGetPayload<{ select: typeof messageSelect }>;

/** Một dòng danh sách cuộc trò chuyện: trạng thái của mình, hai người, tin mới nhất. */
const listItemSelect = {
  status: true,
  conversation: {
    select: {
      id: true,
      userLow: { select: summarySelect },
      userHigh: { select: summarySelect },
      messages: {
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: 1,
        select: {
          senderId: true,
          content: true,
          createdAt: true,
          deletedAt: true,
          _count: { select: { media: true } },
        },
      },
    },
  },
} satisfies Prisma.ConversationMemberSelect;

export type ConversationListRow = Prisma.ConversationMemberGetPayload<{
  select: typeof listItemSelect;
}>;

/** Con trỏ tải tin: vị trí của một tin trong cuộc trò chuyện (giờ gửi, rồi id khi trùng giờ). */
export interface MessageCursor {
  createdAt: Date;
  id: string;
}

export interface NewMessage {
  conversationId: string;
  senderId: string;
  recipientId: string;
  content: string | null;
  mediaIds: readonly string[];
  /** Trạng thái mới của người gửi (gửi tin là ở hộp chính: trả lời Tin nhắn chờ, mở lại sau khi từ chối) */
  senderStatus: ConversationStatus;
  /** Trạng thái mới của người nhận (vd. Tin nhắn chờ sang hộp chính khi đã kết bạn) */
  recipientStatus: ConversationStatus;
  now: Date;
}

class MediaNotAttachable extends Error {}

function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

/** Tin của người kia mà `cm.userId` chưa đọc (tin đã thu hồi không tính). Dùng trong SQL có bí danh `cm`. */
const UNREAD_JOIN = Prisma.sql`
  m.conversationId = cm.conversationId
  AND m.senderId <> cm.userId
  AND m.deletedAt IS NULL
  AND (cm.lastReadAt IS NULL OR m.createdAt > cm.lastReadAt)`;

@Injectable()
export class MessagesRepository {
  constructor(private readonly prisma: PrismaService) {}

  findPerson(id: string): Promise<PersonRow | null> {
    return this.prisma.user.findUnique({ where: { id }, select: personSelect });
  }

  findByPair(pair: ConversationPair): Promise<ConversationRow | null> {
    return this.prisma.conversation.findUnique({
      where: { userLowId_userHighId: pair },
      select: conversationSelect,
    });
  }

  /** Cuộc trò chuyện mà `userId` là thành viên; người ngoài thì `null` (service trả 404, không lộ có tồn tại). */
  findForMember(id: string, userId: string): Promise<ConversationRow | null> {
    return this.prisma.conversation.findFirst({
      where: { id, members: { some: { userId } } },
      select: conversationSelect,
    });
  }

  /**
   * Tạo cuộc trò chuyện cùng hai dòng thành viên. Hai người mở cùng lúc: người ghi sau vấp khóa `unique` của cặp,
   * đọc lại dòng của người kia.
   */
  async create(
    pair: ConversationPair,
    members: { userId: string; status: ConversationStatus }[],
  ): Promise<ConversationRow> {
    try {
      return await this.prisma.conversation.create({
        data: { ...pair, members: { create: members } },
        select: conversationSelect,
      });
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
      const existing = await this.findByPair(pair);
      if (!existing) throw error;
      return existing;
    }
  }

  async setStatus(
    conversationId: string,
    userId: string,
    status: ConversationStatus,
  ): Promise<void> {
    await this.prisma.conversationMember.update({
      where: { conversationId_userId: { conversationId, userId } },
      data: { status },
    });
  }

  async markRead(conversationId: string, userId: string, at: Date): Promise<void> {
    await this.prisma.conversationMember.update({
      where: { conversationId_userId: { conversationId, userId } },
      data: { lastReadAt: at },
    });
  }

  /** Cuộc trò chuyện của một người trong một hộp, chỉ cuộc đã có tin, tin mới nhất trước. */
  async listForUser(
    userId: string,
    status: ConversationStatus,
    page: { skip: number; take: number },
  ): Promise<[ConversationListRow[], number]> {
    const where = {
      userId,
      status,
      conversation: { lastMessageAt: { not: null } },
    } satisfies Prisma.ConversationMemberWhereInput;
    return this.prisma.$transaction([
      this.prisma.conversationMember.findMany({
        where,
        orderBy: [{ conversation: { lastMessageAt: "desc" } }, { conversationId: "desc" }],
        skip: page.skip,
        take: page.take,
        select: listItemSelect,
      }),
      this.prisma.conversationMember.count({ where }),
    ]);
  }

  /** Số tin chưa đọc của `userId` trong từng cuộc trò chuyện (một truy vấn cho cả trang). */
  async unreadByConversation(
    userId: string,
    conversationIds: readonly string[],
  ): Promise<Map<string, number>> {
    if (conversationIds.length === 0) return new Map();
    const rows = await this.prisma.$queryRaw<{ conversationId: string; unread: bigint }[]>`
      SELECT cm.conversationId AS conversationId, COUNT(m.id) AS unread
      FROM conversation_member cm
      JOIN message m ON ${UNREAD_JOIN}
      WHERE cm.userId = ${userId} AND cm.conversationId IN (${Prisma.join([...conversationIds])})
      GROUP BY cm.conversationId`;
    return new Map(rows.map((row) => [row.conversationId, Number(row.unread)]));
  }

  /** Số cuộc trò chuyện có tin chưa đọc ở hộp chính và Tin nhắn chờ. */
  async unreadCounts(userId: string): Promise<{ inbox: number; requests: number }> {
    const rows = await this.prisma.$queryRaw<{ status: string; total: bigint }[]>`
      SELECT cm.status AS status, COUNT(*) AS total
      FROM conversation_member cm
      WHERE cm.userId = ${userId}
        AND cm.status IN ('ACTIVE', 'REQUEST')
        AND EXISTS (SELECT 1 FROM message m WHERE ${UNREAD_JOIN})
      GROUP BY cm.status`;
    const count = (status: string) => Number(rows.find((row) => row.status === status)?.total ?? 0);
    return { inbox: count("ACTIVE"), requests: count("REQUEST") };
  }

  findMessage(
    conversationId: string,
    messageId: string,
  ): Promise<{ id: string; senderId: string; createdAt: Date; deletedAt: Date | null } | null> {
    return this.prisma.message.findFirst({
      where: { id: messageId, conversationId },
      select: { id: true, senderId: true, createdAt: true, deletedAt: true },
    });
  }

  /**
   * Một lô tin theo con trỏ, lấy dư một tin để biết còn nữa không. `before` (hoặc không có con trỏ): cũ hơn, mới
   * nhất trước. `after`: mới hơn, cũ nhất trước.
   */
  listMessages(
    conversationId: string,
    direction: "before" | "after",
    cursor: MessageCursor | null,
    take: number,
  ): Promise<MessageRow[]> {
    const older = direction === "before";
    const comparator = older ? "lt" : "gt";
    const order = older ? "desc" : "asc";
    return this.prisma.message.findMany({
      where: {
        conversationId,
        ...(cursor && {
          OR: [
            { createdAt: { [comparator]: cursor.createdAt } },
            { createdAt: cursor.createdAt, id: { [comparator]: cursor.id } },
          ],
        }),
      },
      orderBy: [{ createdAt: order }, { id: order }],
      take,
      select: messageSelect,
    });
  }

  /**
   * Gửi tin trong một transaction: tạo tin, gắn file (của chính người gửi, chưa gắn tin nào, đúng loại `MESSAGE`;
   * `updateMany` có điều kiện nên hai tin gửi cùng lúc không giành được cùng một file), cập nhật giờ tin cuối,
   * người gửi đọc tới tin này, hai người sang trạng thái service đã tính. File không gắn được: rollback, `null`.
   * Bảng `media` thuộc module files, nhưng gắn file là một phần của việc gửi tin nên làm ở đây cho cùng transaction.
   */
  async createMessage(input: NewMessage): Promise<MessageRow | null> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const created = await tx.message.create({
          data: {
            conversationId: input.conversationId,
            senderId: input.senderId,
            content: input.content,
            createdAt: input.now,
          },
          select: { id: true },
        });
        for (const [position, id] of input.mediaIds.entries()) {
          const { count } = await tx.media.updateMany({
            where: { id, ownerId: input.senderId, messageId: null, purpose: "MESSAGE" },
            data: { messageId: created.id, position },
          });
          if (count !== 1) throw new MediaNotAttachable();
        }
        await tx.conversation.update({
          where: { id: input.conversationId },
          data: { lastMessageAt: input.now },
        });
        await tx.conversationMember.update({
          where: {
            conversationId_userId: { conversationId: input.conversationId, userId: input.senderId },
          },
          data: { status: input.senderStatus, lastReadAt: input.now },
        });
        await tx.conversationMember.update({
          where: {
            conversationId_userId: {
              conversationId: input.conversationId,
              userId: input.recipientId,
            },
          },
          data: { status: input.recipientStatus },
        });
        return tx.message.findUniqueOrThrow({ where: { id: created.id }, select: messageSelect });
      });
    } catch (error) {
      if (error instanceof MediaNotAttachable) return null;
      throw error;
    }
  }

  /**
   * Thu hồi: xóa dòng media của tin, xóa chữ, ghi `deletedAt`, trong một transaction. Trả tin sau khi thu hồi và
   * khóa các file để service xóa trên đĩa sau khi transaction xong.
   */
  async recall(
    messageId: string,
    now: Date,
  ): Promise<{ message: MessageRow; storageKeys: string[] }> {
    return this.prisma.$transaction(async (tx) => {
      const files = await tx.media.findMany({ where: { messageId }, select: { storageKey: true } });
      await tx.media.deleteMany({ where: { messageId } });
      const message = await tx.message.update({
        where: { id: messageId },
        data: { content: null, deletedAt: now },
        select: messageSelect,
      });
      return { message, storageKeys: files.map((file) => file.storageKey) };
    });
  }
}
