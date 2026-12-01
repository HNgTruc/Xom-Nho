import { Injectable } from "@nestjs/common";
import { COMMENT_STATUSES, POST_STATUSES, type NotificationType } from "@xom-nho/api";
import { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../infrastructure/database/prisma.service.js";

const userSummarySelect = {
  id: true,
  name: true,
  username: true,
  image: true,
  avatarId: true,
} satisfies Prisma.UserSelect;

const notificationSelect = {
  id: true,
  type: true,
  actorCount: true,
  postLabel: true,
  readAt: true,
  activityAt: true,
  actor: { select: userSummarySelect },
  post: {
    select: { id: true, slug: true, title: true, excerpt: true, status: true, rejectReason: true },
  },
  comment: { select: { id: true, content: true } },
} satisfies Prisma.NotificationSelect;

export type NotificationRow = Prisma.NotificationGetPayload<{ select: typeof notificationSelect }>;

/** Thông báo về bài, bình luận do trưởng xóm ẩn, hiện lại: vẫn hiện dù bài, bình luận đang ẩn. */
const MODERATION_TYPES: NotificationType[] = [
  "POST_HIDDEN",
  "POST_RESTORED",
  "COMMENT_HIDDEN",
  "COMMENT_RESTORED",
];

/**
 * Chỉ thông báo còn nên hiện (docs/tinh-nang.md mục 6): bài liên quan đang ẩn (hay chưa đăng) thì không hiện, bình
 * luận liên quan đang ẩn thì không hiện; trừ chính thông báo ẩn, hiện lại gửi cho tác giả.
 */
function visibleWhere(userId: string): Prisma.NotificationWhereInput {
  return {
    userId,
    AND: [
      {
        OR: [
          { postId: null },
          { post: { status: POST_STATUSES.PUBLISHED } },
          { type: { in: MODERATION_TYPES } },
        ],
      },
      {
        OR: [
          { commentId: null },
          { comment: { status: COMMENT_STATUSES.VISIBLE } },
          { type: { in: MODERATION_TYPES } },
        ],
      },
    ],
  };
}

export interface CreateNotificationData {
  userId: string;
  type: NotificationType;
  actorId: string | null;
  postId?: string | null;
  /** Tên bài đã bị xóa (`POST_DELETED`) */
  postLabel?: string | null;
  commentId?: string | null;
}

@Injectable()
export class NotificationsRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Mới nhất trước theo `(activityAt, id)`; `before` là thông báo cuối đã có. Lấy dư một dòng để biết còn nữa. */
  async list(
    userId: string,
    cursor: { activityAt: Date; id: string } | null,
    take: number,
  ): Promise<NotificationRow[]> {
    const where = visibleWhere(userId);
    if (cursor) {
      where.OR = [
        { activityAt: { lt: cursor.activityAt } },
        { activityAt: cursor.activityAt, id: { lt: cursor.id } },
      ];
    }
    return this.prisma.notification.findMany({
      where,
      select: notificationSelect,
      orderBy: [{ activityAt: "desc" }, { id: "desc" }],
      take,
    });
  }

  findCursor(userId: string, id: string) {
    return this.prisma.notification.findFirst({
      where: { id, userId },
      select: { id: true, activityAt: true },
    });
  }

  findForUser(userId: string, id: string): Promise<NotificationRow | null> {
    return this.prisma.notification.findFirst({
      where: { id, userId },
      select: notificationSelect,
    });
  }

  countUnread(userId: string): Promise<number> {
    return this.prisma.notification.count({ where: { ...visibleWhere(userId), readAt: null } });
  }

  async markRead(userId: string, id: string, now: Date): Promise<void> {
    await this.prisma.notification.updateMany({
      where: { id, userId, readAt: null },
      data: { readAt: now },
    });
  }

  async markAllRead(userId: string, now: Date): Promise<void> {
    await this.prisma.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt: now },
    });
  }

  async create(data: CreateNotificationData): Promise<NotificationRow> {
    return this.prisma.notification.create({
      data: {
        userId: data.userId,
        type: data.type,
        actorId: data.actorId,
        postId: data.postId ?? null,
        postLabel: data.postLabel ?? null,
        commentId: data.commentId ?? null,
      },
      select: notificationSelect,
    });
  }

  /**
   * Thông báo thích gộp theo bài: có rồi thì cập nhật người thích gần nhất, số người, đẩy lên đầu và thành chưa đọc
   * (`bump`); chưa có thì tạo.
   */
  upsertLikeGroup(data: {
    userId: string;
    postId: string;
    actorId: string;
    actorCount: number;
    now: Date;
  }): Promise<NotificationRow> {
    const groupKey = `like:${data.postId}`;
    return this.prisma.notification.upsert({
      where: { userId_groupKey: { userId: data.userId, groupKey } },
      create: {
        userId: data.userId,
        type: "POST_LIKE",
        actorId: data.actorId,
        actorCount: data.actorCount,
        postId: data.postId,
        groupKey,
        activityAt: data.now,
      },
      update: {
        actorId: data.actorId,
        actorCount: data.actorCount,
        readAt: null,
        activityAt: data.now,
      },
      select: notificationSelect,
    });
  }

  /** Bỏ thích: sửa số người và người thích gần nhất, không đẩy lên đầu; không còn ai thì xóa dòng. */
  async refreshLikeGroup(
    userId: string,
    postId: string,
    latestActorId: string | null,
    count: number,
  ) {
    const groupKey = `like:${postId}`;
    if (!latestActorId || count === 0) {
      await this.prisma.notification.deleteMany({ where: { userId, groupKey } });
      return;
    }
    await this.prisma.notification.updateMany({
      where: { userId, groupKey },
      data: { actorId: latestActorId, actorCount: count },
    });
  }

  /** Người viết bài (để biết gửi cho ai). */
  findPostAuthor(postId: string) {
    return this.prisma.post.findUnique({ where: { id: postId }, select: { authorId: true } });
  }

  findCommentAuthors(commentId: string) {
    return this.prisma.comment.findUnique({
      where: { id: commentId },
      select: {
        authorId: true,
        postId: true,
        parent: { select: { authorId: true } },
        post: { select: { authorId: true } },
      },
    });
  }

  /** Số người thích bài trừ chủ bài, và người thích gần nhất. */
  async likeSummary(postId: string, authorId: string) {
    const where = { postId, userId: { not: authorId } };
    const [count, latest] = await Promise.all([
      this.prisma.postLike.count({ where }),
      this.prisma.postLike.findFirst({
        where,
        orderBy: { createdAt: "desc" },
        select: { userId: true },
      }),
    ]);
    return { count, latestActorId: latest?.userId ?? null };
  }

  /** Lời mời kết bạn giữa hai người không còn chờ (đã chấp nhận, hủy, từ chối, chặn): gỡ thông báo lời mời. */
  async deleteFriendRequests(aId: string, bId: string): Promise<void> {
    await this.prisma.notification.deleteMany({
      where: {
        type: "FRIEND_REQUEST",
        OR: [
          { userId: aId, actorId: bId },
          { userId: bId, actorId: aId },
        ],
      },
    });
  }

  /** Dọn thông báo cũ (giữ 90 ngày). Trả số dòng đã xóa. */
  async deleteOlderThan(cutoff: Date): Promise<number> {
    const result = await this.prisma.notification.deleteMany({
      where: { activityAt: { lt: cutoff } },
    });
    return result.count;
  }
}
