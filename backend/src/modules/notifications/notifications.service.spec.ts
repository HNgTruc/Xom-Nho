import type { NotificationItem } from "@xom-nho/api";
import type { SessionUser } from "../../common/types/session-user.js";
import type { RealtimeService } from "../realtime/realtime.service.js";
import type { NotificationRow, NotificationsRepository } from "./notifications.repository.js";
import { NotificationsService } from "./notifications.service.js";

const lan = { id: "lan", role: "user" } as SessionUser;

function notificationRow(patch: Partial<NotificationRow> = {}): NotificationRow {
  return {
    id: "n1",
    type: "POST_COMMENT",
    actorCount: 1,
    postLabel: null,
    readAt: null,
    activityAt: new Date("2026-11-30T10:00:00.000Z"),
    actor: { id: "minh", name: "Minh", username: "minh", image: null, avatarId: null },
    post: {
      id: "p1",
      slug: "che",
      title: "",
      excerpt: "Nồi chè   đậu đỏ\nchiều nay",
      status: "PUBLISHED",
      rejectReason: null,
    },
    comment: null,
    ...patch,
  };
}

function setup() {
  const repository = {
    list: vi.fn().mockResolvedValue([]),
    findCursor: vi.fn().mockResolvedValue(null),
    countUnread: vi.fn().mockResolvedValue(3),
    markRead: vi.fn().mockResolvedValue(undefined),
    markAllRead: vi.fn().mockResolvedValue(undefined),
    create: vi.fn().mockResolvedValue(notificationRow()),
    upsertLikeGroup: vi.fn().mockResolvedValue(notificationRow({ type: "POST_LIKE" })),
    refreshLikeGroup: vi.fn().mockResolvedValue(undefined),
    findPostAuthor: vi.fn().mockResolvedValue({ authorId: "lan" }),
    findCommentAuthors: vi.fn().mockResolvedValue({
      authorId: "minh",
      postId: "p1",
      parent: null,
      post: { authorId: "lan" },
    }),
    likeSummary: vi.fn().mockResolvedValue({ count: 2, latestActorId: "minh" }),
    deleteFriendRequests: vi.fn().mockResolvedValue(undefined),
    deleteOlderThan: vi.fn().mockResolvedValue(5),
  };
  const realtime = { emit: vi.fn() };
  const service = new NotificationsService(
    repository as unknown as NotificationsRepository,
    realtime as unknown as RealtimeService,
  );
  return { service, repository, realtime };
}

describe("NotificationsService.list", () => {
  it("lấy dư một dòng để biết còn nữa; đầu nội dung bài làm tên bài khi không có tiêu đề", async () => {
    const { service, repository } = setup();
    repository.list.mockResolvedValue([notificationRow(), notificationRow({ id: "n0" })]);

    const page = await service.list(lan, { limit: 1 });

    expect(repository.list).toHaveBeenCalledWith("lan", null, 2);
    expect(page.meta.hasMore).toBe(true);
    expect(page.items).toHaveLength(1);
    expect(page.items[0]?.post?.label).toBe("Nồi chè đậu đỏ chiều nay");
  });

  it("con trỏ không phải của mình: trả rỗng, không truy vấn danh sách", async () => {
    const { service, repository } = setup();
    expect(await service.list(lan, { before: "cua-nguoi-khac", limit: 20 })).toEqual({
      items: [],
      meta: { hasMore: false },
    });
    expect(repository.list).not.toHaveBeenCalled();
  });

  it("lý do ẩn chỉ trả khi bài còn đang ẩn", async () => {
    const { service, repository } = setup();
    const hidden = notificationRow({ type: "POST_HIDDEN", actor: null });
    hidden.post = { ...hidden.post!, status: "ARCHIVED", rejectReason: "Quảng cáo" };
    const restoredLater = notificationRow({ id: "n2", type: "POST_HIDDEN", actor: null });
    repository.list.mockResolvedValue([hidden, restoredLater]);

    const { items } = await service.list(lan, { limit: 20 });
    expect(items.map((item) => item.reason)).toEqual(["Quảng cáo", null]);
    expect(items[0]?.actor).toBeNull();
  });
});

describe("NotificationsService.markRead", () => {
  it("id sai dạng thì bỏ qua; đúng dạng thì chỉ đánh dấu thông báo của mình", async () => {
    const { service, repository } = setup();
    await service.markRead(lan, "../x");
    expect(repository.markRead).not.toHaveBeenCalled();
    await service.markRead(lan, "n1");
    expect(repository.markRead).toHaveBeenCalledWith("lan", "n1", expect.any(Date));
  });
});

describe("NotificationsService: tạo thông báo", () => {
  it("bình luận mới: tạo cho chủ bài và đẩy notification:new kèm số chưa đọc", async () => {
    const { service, repository, realtime } = setup();

    await service.commentCreated("c1", "minh");

    expect(repository.create).toHaveBeenCalledWith({
      userId: "lan",
      type: "POST_COMMENT",
      actorId: "minh",
      postId: "p1",
      commentId: "c1",
    });
    expect(realtime.emit).toHaveBeenCalledWith(
      ["lan"],
      "notification:new",
      expect.objectContaining({ unreadCount: 3 }),
    );
  });

  it("tự thích bài mình: không tạo gì", async () => {
    const { service, repository, realtime } = setup();
    await service.postLiked("p1", "lan");
    expect(repository.upsertLikeGroup).not.toHaveBeenCalled();
    expect(realtime.emit).not.toHaveBeenCalled();
  });

  it("người khác thích: gộp vào thông báo của bài với số người thích (trừ chủ bài)", async () => {
    const { service, repository, realtime } = setup();
    await service.postLiked("p1", "minh");
    expect(repository.upsertLikeGroup).toHaveBeenCalledWith(
      expect.objectContaining({ userId: "lan", postId: "p1", actorId: "minh", actorCount: 2 }),
    );
    expect(realtime.emit).toHaveBeenCalledTimes(1);
  });

  it("bỏ thích: sửa số người, không báo", async () => {
    const { service, repository, realtime } = setup();
    repository.likeSummary.mockResolvedValue({ count: 0, latestActorId: null });
    await service.postLikesChanged("p1");
    expect(repository.refreshLikeGroup).toHaveBeenCalledWith("lan", "p1", null, 0);
    expect(realtime.emit).not.toHaveBeenCalled();
  });

  it("chấp nhận kết bạn: gỡ thông báo lời mời, báo người đã mời", async () => {
    const { service, repository } = setup();
    await service.friendAccepted("minh", "lan");
    expect(repository.deleteFriendRequests).toHaveBeenCalledWith("minh", "lan");
    expect(repository.create).toHaveBeenCalledWith({
      userId: "lan",
      type: "FRIEND_ACCEPT",
      actorId: "minh",
    });
  });

  it("trưởng xóm ẩn bài: báo tác giả, không ghi trưởng xóm là ai; ẩn bài của chính mình: không báo", async () => {
    const { service, repository } = setup();
    await service.postModerated("p1", "lan", "admin", true);
    expect(repository.create).toHaveBeenCalledWith({
      userId: "lan",
      type: "POST_HIDDEN",
      actorId: null,
      postId: "p1",
    });

    repository.create.mockClear();
    await service.postModerated("p1", "admin", "admin", true);
    expect(repository.create).not.toHaveBeenCalled();
  });

  it("trưởng xóm xóa bài: báo tác giả, không trỏ tới bài, giữ tên bài đã cắt gọn; không có lý do", async () => {
    const { service, repository, realtime } = setup();
    repository.create.mockResolvedValue(
      notificationRow({ type: "POST_DELETED", actor: null, post: null, postLabel: "Chè đậu đỏ" }),
    );

    await service.postDeleted({ authorId: "lan", title: null, excerpt: "Chè   đậu đỏ\n" }, "admin");

    expect(repository.create).toHaveBeenCalledWith({
      userId: "lan",
      type: "POST_DELETED",
      actorId: null,
      postLabel: "Chè đậu đỏ",
    });
    const pushed = realtime.emit.mock.calls[0]?.[2] as { notification: NotificationItem };
    expect(pushed.notification).toMatchObject({
      type: "POST_DELETED",
      post: null,
      deletedPostLabel: "Chè đậu đỏ",
      reason: null,
    });
  });

  it("trưởng xóm xóa bài của chính mình: không báo", async () => {
    const { service, repository } = setup();
    await service.postDeleted({ authorId: "admin", title: "Bài", excerpt: "" }, "admin");
    expect(repository.create).not.toHaveBeenCalled();
  });

  it("lỗi khi tạo thông báo không ném ra ngoài (thao tác chính vẫn thành công)", async () => {
    const { service, repository } = setup();
    repository.create.mockRejectedValue(new Error("database bận"));
    await expect(service.friendRequested("minh", "lan")).resolves.toBeUndefined();
  });
});

describe("NotificationsService.cleanupOld", () => {
  it("xóa thông báo cũ hơn 90 ngày", async () => {
    const { service, repository } = setup();
    const now = new Date("2026-11-30T00:00:00.000Z");
    expect(await service.cleanupOld(now)).toBe(5);
    expect(repository.deleteOlderThan).toHaveBeenCalledWith(new Date("2026-09-01T00:00:00.000Z"));
  });
});
