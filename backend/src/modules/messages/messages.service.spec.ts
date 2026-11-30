import type { SessionUser } from "../../common/types/session-user.js";
import { RateLimiter } from "../../infrastructure/rate-limit/rate-limiter.js";
import type { FilesService } from "../files/files.service.js";
import type { FriendsService } from "../friends/friends.service.js";
import type { MessageEvents } from "./message-events.js";
import type {
  ConversationRow,
  MessageRow,
  MessagesRepository,
  PersonRow,
} from "./messages.repository.js";
import { MessagesService } from "./messages.service.js";

const lanUser = { id: "lan", role: "user", name: "Lan", email: "lan@test.local" } as SessionUser;
const admin = { id: "admin", role: "admin", name: "Ad", email: "ad@test.local" } as SessionUser;

function person(id: string, patch: Partial<PersonRow> = {}): PersonRow {
  return {
    id,
    name: id,
    username: id,
    image: null,
    avatarId: null,
    banned: false,
    banExpires: null,
    messagePolicy: "EVERYONE",
    readReceipts: true,
    ...patch,
  };
}

/** Cuộc trò chuyện lan (thấp) với minh (cao). */
function conversation(
  patch: {
    lan?: Partial<PersonRow>;
    minh?: Partial<PersonRow>;
    lanStatus?: "ACTIVE" | "REQUEST" | "DECLINED";
    minhStatus?: "ACTIVE" | "REQUEST" | "DECLINED";
    minhReadAt?: Date | null;
  } = {},
): ConversationRow {
  return {
    id: "c1",
    userLow: person("lan", patch.lan),
    userHigh: person("minh", patch.minh),
    members: [
      { userId: "lan", status: patch.lanStatus ?? "ACTIVE", lastReadAt: null },
      {
        userId: "minh",
        status: patch.minhStatus ?? "ACTIVE",
        lastReadAt: patch.minhReadAt ?? null,
      },
    ],
  };
}

function messageRow(patch: Partial<MessageRow> = {}): MessageRow {
  return {
    id: "m1",
    conversationId: "c1",
    senderId: "lan",
    content: "Chào",
    createdAt: new Date("2026-11-28T10:00:00.000Z"),
    deletedAt: null,
    media: [],
    ...patch,
  };
}

function setup(
  options: {
    conversation?: ConversationRow | null;
    pair?: { friends: boolean; blocked: boolean };
    target?: PersonRow | null;
    rateLimiter?: RateLimiter;
  } = {},
) {
  const repository = {
    findPerson: vi
      .fn()
      .mockResolvedValue(options.target === undefined ? person("minh") : options.target),
    findByPair: vi.fn().mockResolvedValue(null),
    findForMember: vi
      .fn()
      .mockResolvedValue(
        options.conversation === undefined ? conversation() : options.conversation,
      ),
    create: vi.fn().mockResolvedValue(conversation()),
    setStatus: vi.fn().mockResolvedValue(undefined),
    markRead: vi.fn().mockResolvedValue(undefined),
    findMessage: vi.fn().mockResolvedValue({
      id: "m1",
      senderId: "lan",
      createdAt: new Date("2026-11-28T10:00:00.000Z"),
      deletedAt: null,
    }),
    listMessages: vi.fn().mockResolvedValue([]),
    createMessage: vi.fn().mockResolvedValue(messageRow()),
    recall: vi.fn().mockResolvedValue({
      message: messageRow({ content: null, deletedAt: new Date() }),
      storageKeys: ["messages/a.jpg"],
    }),
  };
  const friends = {
    pairFacts: vi.fn().mockResolvedValue(options.pair ?? { friends: false, blocked: false }),
  };
  const files = { removeStoredFiles: vi.fn().mockResolvedValue(undefined) };
  const events = {
    messageCreated: vi.fn(),
    messageDeleted: vi.fn(),
    messageRead: vi.fn(),
    typing: vi.fn(),
  };
  const service = new MessagesService(
    repository as unknown as MessagesRepository,
    friends as unknown as FriendsService,
    files as unknown as FilesService,
    options.rateLimiter ?? new RateLimiter(),
    events as unknown as MessageEvents,
  );
  return { service, repository, friends, files, events };
}

describe("MessagesService.openWith", () => {
  it("nhắn cho chính mình: VALIDATION_ERROR, không truy vấn", async () => {
    const { service, repository } = setup();
    await expect(service.openWith(lanUser, "lan")).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
    expect(repository.findPerson).not.toHaveBeenCalled();
  });

  it("người không có hay id sai dạng: NOT_FOUND", async () => {
    await expect(setup({ target: null }).service.openWith(lanUser, "ai")).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    await expect(setup().service.openWith(lanUser, "../x")).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });

  it("chưa có thì tạo; người kia chỉ cho bạn bè mà chưa kết bạn thì vào Tin nhắn chờ", async () => {
    const { service, repository } = setup({ target: person("minh", { messagePolicy: "FRIENDS" }) });

    await service.openWith(lanUser, "minh");

    expect(repository.create).toHaveBeenCalledWith({ userLowId: "lan", userHighId: "minh" }, [
      { userId: "lan", status: "ACTIVE" },
      { userId: "minh", status: "REQUEST" },
    ]);
  });

  it("bị chặn hay người kia bị cấm thì không tạo được: FORBIDDEN", async () => {
    const blocked = setup({ pair: { friends: false, blocked: true } });
    await expect(blocked.service.openWith(lanUser, "minh")).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    expect(blocked.repository.create).not.toHaveBeenCalled();

    const banned = setup({ target: person("minh", { banned: true }) });
    await expect(banned.service.openWith(lanUser, "minh")).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
  });

  it("đã có mà mình từng từ chối thì mở lại về hộp chính", async () => {
    const { service, repository } = setup();
    repository.findByPair.mockResolvedValue(conversation({ lanStatus: "DECLINED" }));

    const detail = await service.openWith(lanUser, "minh");

    expect(repository.setStatus).toHaveBeenCalledWith("c1", "lan", "ACTIVE");
    expect(detail.status).toBe("ACTIVE");
    expect(repository.create).not.toHaveBeenCalled();
  });
});

describe("MessagesService: người ngoài cuộc trò chuyện", () => {
  it.each([
    ["hàng xóm khác", lanUser],
    ["trưởng xóm", admin],
  ])("%s đọc cuộc trò chuyện, tin, gửi, thu hồi đều nhận NOT_FOUND", async (_name, user) => {
    const { service } = setup({ conversation: null });
    for (const call of [
      () => service.get(user, "c1"),
      () => service.messages(user, "c1", { limit: 30 }),
      () => service.send(user, "c1", { content: "x", mediaIds: [] }),
      () => service.recall(user, "c1", "m1"),
      () => service.markRead(user, "c1"),
    ]) {
      await expect(call()).rejects.toMatchObject({ code: "NOT_FOUND" });
    }
  });
});

describe("MessagesService.send", () => {
  it("gửi xong phát message:new cho cả hai người; người gửi về hộp chính", async () => {
    const { service, repository, events } = setup();

    const message = await service.send(lanUser, "c1", { content: "Chào", mediaIds: [] });

    expect(message).toMatchObject({ id: "m1", content: "Chào", deletedAt: null });
    expect(repository.createMessage).toHaveBeenCalledWith(
      expect.objectContaining({ senderId: "lan", recipientId: "minh", senderStatus: "ACTIVE" }),
    );
    expect(events.messageCreated).toHaveBeenCalledWith(["lan", "minh"], {
      conversationId: "c1",
      message,
    });
  });

  it("người kia ở Tin nhắn chờ mà hai người đã kết bạn thì chuyển người kia sang hộp chính", async () => {
    const { service, repository } = setup({
      conversation: conversation({ minhStatus: "REQUEST" }),
      pair: { friends: true, blocked: false },
    });
    await service.send(lanUser, "c1", { content: "Chào", mediaIds: [] });
    expect(repository.createMessage).toHaveBeenCalledWith(
      expect.objectContaining({ recipientStatus: "ACTIVE" }),
    );
  });

  it("chặn, người kia bị cấm hay đã từ chối: FORBIDDEN, không ghi, không phát", async () => {
    for (const options of [
      { pair: { friends: false, blocked: true } },
      { conversation: conversation({ minh: { banned: true } }) },
      { conversation: conversation({ minhStatus: "DECLINED" }) },
    ]) {
      const { service, repository, events } = setup(options);
      await expect(
        service.send(lanUser, "c1", { content: "x", mediaIds: [] }),
      ).rejects.toMatchObject({
        code: "FORBIDDEN",
      });
      expect(repository.createMessage).not.toHaveBeenCalled();
      expect(events.messageCreated).not.toHaveBeenCalled();
    }
  });

  it("file không gắn được: VALIDATION_ERROR ở trường mediaIds", async () => {
    const { service, repository } = setup();
    repository.createMessage.mockResolvedValue(null);
    await expect(
      service.send(lanUser, "c1", { content: null, mediaIds: ["f1"] }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR", fields: { mediaIds: expect.any(String) } });
  });

  it("quá 20 tin trong 30 giây: RATE_LIMITED", async () => {
    const { service } = setup({ rateLimiter: new RateLimiter(() => 1000) });
    for (let i = 0; i < 20; i++) await service.send(lanUser, "c1", { content: "x", mediaIds: [] });
    await expect(service.send(lanUser, "c1", { content: "x", mediaIds: [] })).rejects.toMatchObject(
      {
        code: "RATE_LIMITED",
      },
    );
  });
});

describe("MessagesService.recall", () => {
  it("thu hồi tin của mình: xóa file trên đĩa, phát message:deleted cho cả hai", async () => {
    const { service, files, events } = setup();

    const message = await service.recall(lanUser, "c1", "m1");

    expect(message).toMatchObject({ content: null, media: [] });
    expect(message.deletedAt).not.toBeNull();
    expect(files.removeStoredFiles).toHaveBeenCalledWith(["messages/a.jpg"]);
    expect(events.messageDeleted).toHaveBeenCalledWith(["lan", "minh"], {
      conversationId: "c1",
      messageId: "m1",
    });
  });

  it("tin của người kia: FORBIDDEN; tin không có: NOT_FOUND", async () => {
    const other = setup();
    other.repository.findMessage.mockResolvedValue({
      id: "m1",
      senderId: "minh",
      createdAt: new Date(),
      deletedAt: null,
    });
    await expect(other.service.recall(lanUser, "c1", "m1")).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    expect(other.repository.recall).not.toHaveBeenCalled();

    const missing = setup();
    missing.repository.findMessage.mockResolvedValue(null);
    await expect(missing.service.recall(lanUser, "c1", "m9")).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });

  it("thu hồi lặp lại: không lỗi, không phát lại sự kiện", async () => {
    const { service, repository, events } = setup();
    repository.findMessage.mockResolvedValue({
      id: "m1",
      senderId: "lan",
      createdAt: new Date(),
      deletedAt: new Date(),
    });
    await service.recall(lanUser, "c1", "m1");
    expect(events.messageDeleted).not.toHaveBeenCalled();
  });
});

describe("MessagesService.markRead và Đã xem", () => {
  it("cả hai bật Đã xem: ghi mốc và báo cho người kia", async () => {
    const { service, repository, events } = setup();
    await service.markRead(lanUser, "c1");
    expect(repository.markRead).toHaveBeenCalledWith("c1", "lan", expect.any(Date));
    expect(events.messageRead).toHaveBeenCalledWith(
      ["minh"],
      expect.objectContaining({ conversationId: "c1", userId: "lan" }),
    );
  });

  it("một bên tắt Đã xem: vẫn ghi mốc (đếm chưa đọc) nhưng không báo, chi tiết không có otherLastReadAt", async () => {
    const readAt = new Date("2026-11-28T11:00:00.000Z");
    const { service, repository, events } = setup({
      conversation: conversation({ minh: { readReceipts: false }, minhReadAt: readAt }),
    });
    await service.markRead(lanUser, "c1");
    expect(repository.markRead).toHaveBeenCalled();
    expect(events.messageRead).not.toHaveBeenCalled();
    expect((await service.get(lanUser, "c1")).otherLastReadAt).toBeNull();
  });

  it("cả hai bật: chi tiết có otherLastReadAt", async () => {
    const readAt = new Date("2026-11-28T11:00:00.000Z");
    const { service } = setup({ conversation: conversation({ minhReadAt: readAt }) });
    expect((await service.get(lanUser, "c1")).otherLastReadAt).toBe(readAt.toISOString());
  });
});

describe("MessagesService.typing", () => {
  it("thành viên, gửi được tin: báo cho người kia, không báo lại cho mình", async () => {
    const { service, events } = setup();
    expect(await service.typing("lan", "c1")).toBe(true);
    expect(events.typing).toHaveBeenCalledWith(["minh"], { conversationId: "c1", userId: "lan" });
  });

  it("người ngoài cuộc trò chuyện hay id sai dạng: bỏ qua, không lỗi", async () => {
    const { service, events } = setup({ conversation: null });
    expect(await service.typing("khoa", "c1")).toBe(false);
    expect(await service.typing("lan", "../x")).toBe(false);
    expect(events.typing).not.toHaveBeenCalled();
  });

  it("cuộc trò chuyện còn trong Tin nhắn chờ của người kia: không báo", async () => {
    const { service, events } = setup({ conversation: conversation({ minhStatus: "REQUEST" }) });
    expect(await service.typing("lan", "c1")).toBe(false);
    expect(events.typing).not.toHaveBeenCalled();
  });

  it("bị chặn: không báo", async () => {
    const { service, events } = setup({ pair: { friends: false, blocked: true } });
    expect(await service.typing("lan", "c1")).toBe(false);
    expect(events.typing).not.toHaveBeenCalled();
  });

  it("gửi dày hơn 1 lần / 2 giây: lần sau bỏ qua; qua 2 giây thì báo lại", async () => {
    let now = 0;
    const { service, events } = setup({ rateLimiter: new RateLimiter(() => now) });
    expect(await service.typing("lan", "c1")).toBe(true);
    now = 1500;
    expect(await service.typing("lan", "c1")).toBe(false);
    now = 2100;
    expect(await service.typing("lan", "c1")).toBe(true);
    expect(events.typing).toHaveBeenCalledTimes(2);
  });
});

describe("MessagesService.accept, decline", () => {
  it("chấp nhận Tin nhắn chờ thì sang hộp chính", async () => {
    const { service, repository } = setup({ conversation: conversation({ lanStatus: "REQUEST" }) });
    expect((await service.accept(lanUser, "c1")).status).toBe("ACTIVE");
    expect(repository.setStatus).toHaveBeenCalledWith("c1", "lan", "ACTIVE");
  });

  it("từ chối Tin nhắn chờ thì DECLINED; cuộc ở hộp chính thì không từ chối được", async () => {
    const request = setup({ conversation: conversation({ lanStatus: "REQUEST" }) });
    expect((await request.service.decline(lanUser, "c1")).status).toBe("DECLINED");

    const active = setup();
    await expect(active.service.decline(lanUser, "c1")).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
  });
});

describe("MessagesService.messages", () => {
  it("lấy dư một tin để biết còn nữa; trả đúng số tin xin", async () => {
    const { service, repository } = setup();
    repository.listMessages.mockResolvedValue([messageRow({ id: "m3" }), messageRow({ id: "m2" })]);

    const page = await service.messages(lanUser, "c1", { limit: 1 });

    expect(repository.listMessages).toHaveBeenCalledWith("c1", "before", null, 2);
    expect(page.items.map((m) => m.id)).toEqual(["m3"]);
    expect(page.meta).toEqual({ hasMore: true });
  });

  it("con trỏ after dùng vị trí của tin đó; tin không thuộc cuộc trò chuyện: NOT_FOUND", async () => {
    const { service, repository } = setup();
    await service.messages(lanUser, "c1", { after: "m1", limit: 100 });
    expect(repository.listMessages).toHaveBeenCalledWith(
      "c1",
      "after",
      { createdAt: new Date("2026-11-28T10:00:00.000Z"), id: "m1" },
      101,
    );

    repository.findMessage.mockResolvedValue(null);
    await expect(
      service.messages(lanUser, "c1", { before: "m9", limit: 30 }),
    ).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });

  it("tin đã thu hồi trả ra không có chữ, không có file", async () => {
    const { service, repository } = setup();
    repository.listMessages.mockResolvedValue([
      messageRow({
        content: "còn sót",
        deletedAt: new Date(),
        media: [{ id: "f1", kind: "IMAGE", mimeType: "image/png" }],
      }),
    ]);
    const page = await service.messages(lanUser, "c1", { limit: 30 });
    expect(page.items[0]).toMatchObject({ content: null, media: [] });
  });
});
