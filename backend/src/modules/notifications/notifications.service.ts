import { Injectable, Logger } from "@nestjs/common";
import {
  LIMITS,
  type ListNotificationsQuery,
  NOTIFICATION_TYPES,
  type NotificationItem,
  type NotificationsMeta,
  type NotificationUnread,
  pathIdSchema,
  REALTIME_EVENTS,
} from "@xom-nho/api";
import type { SessionUser } from "../../common/types/session-user.js";
import { RealtimeService } from "../realtime/realtime.service.js";
import { postLabel, toNotificationItem } from "./notifications.mapper.js";
import { NotificationsPolicy } from "./notifications.policy.js";
import { type NotificationRow, NotificationsRepository } from "./notifications.repository.js";

const DAY_MS = 24 * 60 * 60 * 1000;

/** Danh sách theo con trỏ: `ResponseInterceptor` đổi thành `{ data: items, meta }`. */
export interface NotificationsPage {
  items: NotificationItem[];
  meta: NotificationsMeta;
}

/**
 * Thông báo (docs/tinh-nang.md mục 6, docs/api.md mục "Thông báo", chốt 2026-11-30).
 *
 * Phần đọc: danh sách của mình, số chưa đọc, đánh dấu đã đọc. Chỉ chính người nhận thấy thông báo của mình.
 *
 * Phần tạo (module khác gọi sau khi đã ghi database xong): `commentCreated`, `postLiked`, `postLikesChanged`,
 * `friendRequested`, `friendAccepted`, `friendRequestsCleared`, `postModerated`, `postDeleted`, `commentModerated`. Các hàm này
 * không bao giờ ném lỗi: thông báo hỏng thì ghi log, thao tác chính (bình luận, thích...) vẫn thành công. Tạo xong
 * thì đẩy `notification:new` cho người nhận.
 */
@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly notificationsRepository: NotificationsRepository,
    private readonly realtime: RealtimeService,
  ) {}

  async list(user: SessionUser, query: ListNotificationsQuery): Promise<NotificationsPage> {
    let cursor: { activityAt: Date; id: string } | null = null;
    if (query.before) {
      cursor = await this.notificationsRepository.findCursor(user.id, query.before);
      // Con trỏ không phải của mình hay đã bị dọn: coi như hết
      if (!cursor) return { items: [], meta: { hasMore: false } };
    }
    const rows = await this.notificationsRepository.list(user.id, cursor, query.limit + 1);
    return {
      items: rows.slice(0, query.limit).map(toNotificationItem),
      meta: { hasMore: rows.length > query.limit },
    };
  }

  async unread(user: SessionUser): Promise<NotificationUnread> {
    return { count: await this.notificationsRepository.countUnread(user.id) };
  }

  /** Đánh dấu một thông báo đã đọc. Không phải của mình, không có, id sai dạng: bỏ qua (không lộ là có). */
  async markRead(user: SessionUser, id: string): Promise<null> {
    if (pathIdSchema.safeParse(id).success) {
      await this.notificationsRepository.markRead(user.id, id, new Date());
    }
    return null;
  }

  async markAllRead(user: SessionUser): Promise<null> {
    await this.notificationsRepository.markAllRead(user.id, new Date());
    return null;
  }

  // ===== Tạo thông báo (module khác gọi) =====

  /** Bình luận hay trả lời mới: báo chủ bài và người viết bình luận gốc (NotificationsPolicy). */
  async commentCreated(commentId: string, actorId: string): Promise<void> {
    await this.safely("bình luận", async () => {
      const comment = await this.notificationsRepository.findCommentAuthors(commentId);
      if (!comment) return;
      const recipients = NotificationsPolicy.commentRecipients({
        actorId,
        postAuthorId: comment.post.authorId,
        parentAuthorId: comment.parent?.authorId ?? null,
      });
      for (const recipient of recipients) {
        await this.push(
          await this.notificationsRepository.create({
            userId: recipient.userId,
            type: recipient.type,
            actorId,
            postId: comment.postId,
            commentId,
          }),
          recipient.userId,
        );
      }
    });
  }

  /** Có lượt thích mới: cập nhật thông báo gộp của bài, đẩy lên đầu, thành chưa đọc. */
  async postLiked(postId: string, actorId: string): Promise<void> {
    await this.safely("thích bài", async () => {
      const post = await this.notificationsRepository.findPostAuthor(postId);
      if (!post || !NotificationsPolicy.notifiesOwner(post.authorId, actorId)) return;
      const { count } = await this.notificationsRepository.likeSummary(postId, post.authorId);
      if (count === 0) return;
      const row = await this.notificationsRepository.upsertLikeGroup({
        userId: post.authorId,
        postId,
        actorId,
        actorCount: count,
        now: new Date(),
      });
      await this.push(row, post.authorId);
    });
  }

  /** Bỏ thích (hay chuyển sang Không thích): sửa số người, không báo; không còn ai thì gỡ thông báo. */
  async postLikesChanged(postId: string): Promise<void> {
    await this.safely("bỏ thích", async () => {
      const post = await this.notificationsRepository.findPostAuthor(postId);
      if (!post) return;
      const summary = await this.notificationsRepository.likeSummary(postId, post.authorId);
      await this.notificationsRepository.refreshLikeGroup(
        post.authorId,
        postId,
        summary.latestActorId,
        summary.count,
      );
    });
  }

  async friendRequested(actorId: string, targetId: string): Promise<void> {
    await this.safely("lời mời kết bạn", async () => {
      const row = await this.notificationsRepository.create({
        userId: targetId,
        type: NOTIFICATION_TYPES.FRIEND_REQUEST,
        actorId,
      });
      await this.push(row, targetId);
    });
  }

  /** `actorId` chấp nhận lời mời của `requesterId`: gỡ thông báo lời mời, báo người đã mời. */
  async friendAccepted(actorId: string, requesterId: string): Promise<void> {
    await this.safely("chấp nhận kết bạn", async () => {
      await this.notificationsRepository.deleteFriendRequests(actorId, requesterId);
      const row = await this.notificationsRepository.create({
        userId: requesterId,
        type: NOTIFICATION_TYPES.FRIEND_ACCEPT,
        actorId,
      });
      await this.push(row, requesterId);
    });
  }

  /** Lời mời không còn chờ (hủy, từ chối, chặn): gỡ thông báo lời mời giữa hai người. */
  async friendRequestsCleared(aId: string, bId: string): Promise<void> {
    await this.safely("gỡ lời mời", () =>
      this.notificationsRepository.deleteFriendRequests(aId, bId),
    );
  }

  /** Trưởng xóm ẩn hay hiện lại bài: báo tác giả (không cho biết trưởng xóm nào). */
  async postModerated(
    postId: string,
    authorId: string,
    adminId: string,
    hidden: boolean,
  ): Promise<void> {
    if (!NotificationsPolicy.notifiesOwner(authorId, adminId)) return;
    await this.safely("ẩn bài", async () => {
      const row = await this.notificationsRepository.create({
        userId: authorId,
        type: hidden ? NOTIFICATION_TYPES.POST_HIDDEN : NOTIFICATION_TYPES.POST_RESTORED,
        actorId: null,
        postId,
      });
      await this.push(row, authorId);
    });
  }

  /**
   * Trưởng xóm đã xóa hẳn bài: báo tác giả, không kèm lý do (chốt 2026-12-01). Gọi **sau khi** xóa xong, nên thông
   * báo không trỏ tới bài (bài đã mất), chỉ giữ tên bài lúc xóa. Trưởng xóm xóa bài của chính mình thì không báo.
   */
  async postDeleted(
    post: { authorId: string; title: string | null; excerpt: string },
    adminId: string,
  ): Promise<void> {
    if (!NotificationsPolicy.notifiesOwner(post.authorId, adminId)) return;
    await this.safely("xóa bài", async () => {
      const row = await this.notificationsRepository.create({
        userId: post.authorId,
        type: NOTIFICATION_TYPES.POST_DELETED,
        actorId: null,
        postLabel: postLabel(post),
      });
      await this.push(row, post.authorId);
    });
  }

  /** Trưởng xóm ẩn hay hiện lại bình luận: báo người viết. */
  async commentModerated(
    comment: { id: string; postId: string; authorId: string },
    adminId: string,
    hidden: boolean,
  ): Promise<void> {
    if (!NotificationsPolicy.notifiesOwner(comment.authorId, adminId)) return;
    await this.safely("ẩn bình luận", async () => {
      const row = await this.notificationsRepository.create({
        userId: comment.authorId,
        type: hidden ? NOTIFICATION_TYPES.COMMENT_HIDDEN : NOTIFICATION_TYPES.COMMENT_RESTORED,
        actorId: null,
        postId: comment.postId,
        commentId: comment.id,
      });
      await this.push(row, comment.authorId);
    });
  }

  /** Xóa thông báo cũ hơn 90 ngày (`NotificationsScheduler`, mỗi đêm). */
  cleanupOld(now = new Date()): Promise<number> {
    const cutoff = new Date(now.getTime() - LIMITS.NOTIFICATION_RETENTION_DAYS * DAY_MS);
    return this.notificationsRepository.deleteOlderThan(cutoff);
  }

  private async push(row: NotificationRow, userId: string): Promise<void> {
    const unreadCount = await this.notificationsRepository.countUnread(userId);
    this.realtime.emit([userId], REALTIME_EVENTS.NOTIFICATION_NEW, {
      notification: toNotificationItem(row),
      unreadCount,
    });
  }

  private async safely(label: string, work: () => Promise<void>): Promise<void> {
    try {
      await work();
    } catch (error) {
      this.logger.error(`Không tạo được thông báo ${label}: ${String(error)}`);
    }
  }
}
