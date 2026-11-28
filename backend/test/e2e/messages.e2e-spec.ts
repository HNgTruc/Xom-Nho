import { existsSync } from "node:fs";
import { join } from "node:path";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { FILE_MESSAGES, MESSAGE_MESSAGES } from "@xom-nho/api";
import request from "supertest";
import type { PrismaClient } from "../../src/generated/prisma/client.js";
import { createTestApp } from "../fixtures/app.js";
import { createTestPrisma, resetDatabase } from "../fixtures/database.js";
import { signUp } from "../fixtures/session.js";

type Account = { cookie: string; id: string };

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d]);
const MP4 = Buffer.concat([
  Buffer.from([0, 0, 0, 0x20]),
  Buffer.from("ftypisom"),
  Buffer.alloc(2048, 7),
]);

/** File tải lên trong test nằm ở UPLOAD_DIR tạm (vitest.config.e2e.ts). */
const onDisk = (storageKey: string) => existsSync(join(process.env.UPLOAD_DIR ?? "", storageKey));

/**
 * Tin nhắn riêng (docs/tinh-nang.md mục 5, docs/api.md mục "Tin nhắn riêng", docs/phan-quyen.md). Socket.IO chưa
 * có (bước 4): ở đây chỉ kiểm tra REST và quyền.
 */
describe("Tin nhắn riêng (/api/v1/conversations)", () => {
  let app: NestExpressApplication;
  let prisma: PrismaClient;
  let lan: Account;
  let minh: Account;
  let khoa: Account;
  let admin: Account;

  const http = () => request(app.getHttpServer());
  const api = (
    who: Account | null,
    method: "get" | "put" | "post" | "patch" | "delete",
    path: string,
  ) => {
    const req = http()[method](`/api/v1${path}`);
    return who ? req.set("Cookie", who.cookie) : req;
  };
  const open = async (who: Account, other: Account) =>
    (await api(who, "put", `/conversations/with/${other.id}`).expect(200)).body.data;
  const send = (who: Account, conversationId: string, body: Record<string, unknown>) =>
    api(who, "post", `/conversations/${conversationId}/messages`).send(body);
  const list = async (who: Account, folder = "inbox") =>
    (await api(who, "get", `/conversations?folder=${folder}`).expect(200)).body;
  const unread = async (who: Account) =>
    (await api(who, "get", "/conversations/unread").expect(200)).body.data;
  const uploadForMessage = (who: Account, data: Buffer, filename = "anh.png", type = "image/png") =>
    api(who, "post", "/files?purpose=message").attach("file", data, {
      filename,
      contentType: type,
    });

  beforeAll(async () => {
    app = await createTestApp();
    prisma = createTestPrisma();
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
    lan = await signUp(app, prisma, "lan@test.local");
    minh = await signUp(app, prisma, "minh@test.local");
    khoa = await signUp(app, prisma, "khoa@test.local", "author");
    admin = await signUp(app, prisma, "admin@test.local", "admin");
  });

  afterAll(async () => {
    await resetDatabase(prisma);
    await prisma.$disconnect();
    await app.close();
  });

  it("hai người nhắn cho nhau: tin vào hộp chính, có số chưa đọc, đọc xong về 0, thấy Đã xem", async () => {
    const conversation = await open(lan, minh);
    expect(conversation).toMatchObject({ status: "ACTIVE", canSend: true, otherLastReadAt: null });
    // Chưa có tin: người kia chưa thấy cuộc trò chuyện
    expect((await list(minh)).data).toEqual([]);

    const sent = await send(lan, conversation.id, { content: "  Chào Minh  " }).expect(201);
    expect(sent.body.data).toMatchObject({ senderId: lan.id, content: "Chào Minh", media: [] });

    const inbox = await list(minh);
    expect(inbox.data).toHaveLength(1);
    expect(inbox.data[0]).toMatchObject({
      id: conversation.id,
      other: { id: lan.id },
      unreadCount: 1,
      status: "ACTIVE",
      lastMessage: { preview: "Chào Minh", senderId: lan.id, hasMedia: false, deleted: false },
    });
    expect(inbox.data[0].other).not.toHaveProperty("email");
    expect(await unread(minh)).toEqual({ inbox: 1, requests: 0 });
    expect(await unread(lan)).toEqual({ inbox: 0, requests: 0 });

    await api(minh, "put", `/conversations/${conversation.id}/read`).expect(200);
    expect(await unread(minh)).toEqual({ inbox: 0, requests: 0 });
    const detail = (await api(lan, "get", `/conversations/${conversation.id}`).expect(200)).body
      .data;
    expect(detail.otherLastReadAt).not.toBeNull();
  });

  it("mở lại với cùng người thì ra cùng cuộc trò chuyện, từ phía nào cũng vậy", async () => {
    const first = await open(lan, minh);
    expect((await open(lan, minh)).id).toBe(first.id);
    expect((await open(minh, lan)).id).toBe(first.id);
    expect(await prisma.conversation.count()).toBe(1);
  });

  describe("Tin nhắn chờ (người nhận chỉ cho bạn bè nhắn thẳng)", () => {
    beforeEach(async () => {
      await prisma.user.update({ where: { id: minh.id }, data: { messagePolicy: "FRIENDS" } });
    });

    it("người lạ nhắn thì vào Tin nhắn chờ, không cộng vào số hộp chính", async () => {
      const { id } = await open(lan, minh);
      await send(lan, id, { content: "Chào bạn" }).expect(201);

      expect((await list(minh)).data).toEqual([]);
      expect((await list(minh, "requests")).data[0]).toMatchObject({ id, status: "REQUEST" });
      expect(await unread(minh)).toEqual({ inbox: 0, requests: 1 });
      // Người gửi vẫn thấy ở hộp chính của mình
      expect((await list(lan)).data[0]).toMatchObject({ id, status: "ACTIVE" });
    });

    it("bạn bè nhắn thì vào hộp chính", async () => {
      const [low, high] = [lan.id, minh.id].sort();
      await prisma.friendship.create({
        data: { userLowId: low!, userHighId: high!, requesterId: lan.id, status: "ACCEPTED" },
      });
      const { id } = await open(lan, minh);
      await send(lan, id, { content: "Chào bạn" }).expect(201);
      expect((await list(minh)).data[0]).toMatchObject({ id, status: "ACTIVE" });
    });

    it("người nhận trả lời thì coi như chấp nhận, sang hộp chính", async () => {
      const { id } = await open(lan, minh);
      await send(lan, id, { content: "Chào bạn" }).expect(201);
      await send(minh, id, { content: "Chào lại" }).expect(201);
      expect((await list(minh)).data[0]).toMatchObject({ id, status: "ACTIVE" });
    });

    it("từ chối thì người gửi không nhắn tiếp được; người từ chối mở lại thì nhắn lại bình thường", async () => {
      const { id } = await open(lan, minh);
      await send(lan, id, { content: "Chào bạn" }).expect(201);

      const declined = await api(minh, "post", `/conversations/${id}/decline`).expect(200);
      expect(declined.body.data.status).toBe("DECLINED");
      expect((await list(minh, "requests")).data).toEqual([]);

      const blocked = await send(lan, id, { content: "Sao vậy?" }).expect(403);
      expect(blocked.body.error.message).toBe(MESSAGE_MESSAGES.CANNOT_SEND);
      // Bên bị từ chối không tự gỡ được
      expect((await open(lan, minh)).canSend).toBe(false);

      expect((await open(minh, lan)).status).toBe("ACTIVE");
      await send(lan, id, { content: "Chào lại nhé" }).expect(201);
    });

    it("chấp nhận thì sang hộp chính; cuộc ở hộp chính thì không từ chối được", async () => {
      const { id } = await open(lan, minh);
      await send(lan, id, { content: "Chào bạn" }).expect(201);
      const accepted = await api(minh, "post", `/conversations/${id}/accept`).expect(200);
      expect(accepted.body.data.status).toBe("ACTIVE");
      await api(minh, "post", `/conversations/${id}/decline`).expect(400);
    });
  });

  describe("chặn, cấm", () => {
    it("bị chặn (chiều nào cũng vậy) thì không gửi được, cùng một câu; lịch sử vẫn đọc được", async () => {
      const { id } = await open(lan, minh);
      await send(lan, id, { content: "Chào" }).expect(201);
      await api(minh, "put", `/blocks/${lan.id}`).expect(200);

      for (const who of [lan, minh]) {
        const res = await send(who, id, { content: "Còn đó không?" }).expect(403);
        expect(res.body.error.message).toBe(MESSAGE_MESSAGES.CANNOT_SEND);
      }
      const history = await api(lan, "get", `/conversations/${id}/messages`).expect(200);
      expect(history.body.data).toHaveLength(1);
      // Vẫn hiện trong danh sách, chỉ đọc (chốt 2026-11-28)
      expect((await list(lan)).data).toHaveLength(1);
      expect((await api(lan, "get", `/conversations/${id}`).expect(200)).body.data.canSend).toBe(
        false,
      );
    });

    it("chưa có cuộc trò chuyện mà bị chặn hay người kia bị cấm thì không mở được", async () => {
      await api(minh, "put", `/blocks/${lan.id}`).expect(200);
      await api(lan, "put", `/conversations/with/${minh.id}`).expect(403);

      await prisma.user.update({ where: { id: khoa.id }, data: { banned: true } });
      await api(lan, "put", `/conversations/with/${khoa.id}`).expect(403);
    });

    it("tự nhắn cho mình: 400; người không có: 404", async () => {
      await api(lan, "put", `/conversations/with/${lan.id}`).expect(400);
      await api(lan, "put", "/conversations/with/khongco").expect(404);
    });
  });

  describe("người ngoài cuộc trò chuyện", () => {
    it.each(["khoa", "admin"])(
      "%s nhận 404 khi đọc, gửi, thu hồi, đánh dấu đã đọc",
      async (name) => {
        const outsider = name === "admin" ? admin : khoa;
        const { id } = await open(lan, minh);
        const message = (await send(lan, id, { content: "Bí mật" }).expect(201)).body.data;

        await api(outsider, "get", `/conversations/${id}`).expect(404);
        await api(outsider, "get", `/conversations/${id}/messages`).expect(404);
        await send(outsider, id, { content: "Chen ngang" }).expect(404);
        await api(outsider, "delete", `/conversations/${id}/messages/${message.id}`).expect(404);
        await api(outsider, "put", `/conversations/${id}/read`).expect(404);
        expect((await list(outsider)).data).toEqual([]);
      },
    );

    it("người bị cấm: 403 ở mọi route tin nhắn (AuthGuard chặn trước)", async () => {
      const { id } = await open(lan, minh);
      await prisma.user.update({ where: { id: lan.id }, data: { banned: true } });
      await api(lan, "get", "/conversations").expect(403);
      await api(lan, "get", `/conversations/${id}/messages`).expect(403);
      await send(lan, id, { content: "x" }).expect(403);
      await api(lan, "post", "/files?purpose=message")
        .attach("file", PNG, { filename: "a.png", contentType: "image/png" })
        .expect(403);
    });

    it("khách: 401", async () => {
      await api(null, "get", "/conversations").expect(401);
      await api(null, "get", "/conversations/unread").expect(401);
    });
  });

  describe("file trong tin nhắn", () => {
    it("ảnh, video lưu ở messages/; chỉ hai người xem được, trưởng xóm và người khác 404", async () => {
      const { id } = await open(lan, minh);
      const image = (await uploadForMessage(lan, PNG).expect(201)).body.data;
      const video = (await uploadForMessage(lan, MP4, "clip.mp4", "video/mp4").expect(201)).body
        .data;
      const rows = await prisma.media.findMany({ where: { id: { in: [image.id, video.id] } } });
      expect(
        rows.every((row) => row.purpose === "MESSAGE" && row.storageKey.startsWith("messages/")),
      ).toBe(true);

      // Chưa gửi: chỉ người tải lên
      await api(minh, "get", `/files/${image.id}`).expect(404);

      const sent = await send(lan, id, { mediaIds: [image.id, video.id] }).expect(201);
      expect(sent.body.data.content).toBeNull();
      expect(sent.body.data.media.map((m: { id: string }) => m.id)).toEqual([image.id, video.id]);
      expect((await list(minh)).data[0].lastMessage).toMatchObject({ preview: "", hasMedia: true });

      await api(lan, "get", `/files/${image.id}`).expect(200);
      await api(minh, "get", `/files/${image.id}`).expect(200);
      await api(khoa, "get", `/files/${image.id}`).expect(404);
      await api(admin, "get", `/files/${image.id}`).expect(404);
    });

    it("không gắn được file của người khác, file cho bài viết, hay file đã gửi", async () => {
      const { id } = await open(lan, minh);
      const minhFile = (await uploadForMessage(minh, PNG).expect(201)).body.data;
      const postFile = (
        await api(lan, "post", "/files").attach("file", PNG, {
          filename: "a.png",
          contentType: "image/png",
        })
      ).body.data;

      for (const mediaId of [minhFile.id, postFile.id]) {
        const res = await send(lan, id, { mediaIds: [mediaId] }).expect(400);
        expect(res.body.error.fields.mediaIds).toBe(FILE_MESSAGES.NOT_ATTACHABLE);
      }
      expect(await prisma.message.count()).toBe(0);

      const mine = (await uploadForMessage(lan, PNG).expect(201)).body.data;
      await send(lan, id, { mediaIds: [mine.id] }).expect(201);
      await send(lan, id, { mediaIds: [mine.id] }).expect(400);
    });

    it("tin rỗng hay quá 4 file: 400", async () => {
      const { id } = await open(lan, minh);
      await send(lan, id, { content: "   " }).expect(400);
      await send(lan, id, { mediaIds: ["a", "b", "c", "d", "e"] }).expect(400);
    });
  });

  describe("thu hồi", () => {
    it("người gửi thu hồi: chữ và file bị xóa (cả trên đĩa), hai bên thấy tin đã thu hồi", async () => {
      const { id } = await open(lan, minh);
      const image = (await uploadForMessage(lan, PNG).expect(201)).body.data;
      const message = (
        await send(lan, id, { content: "Gửi nhầm", mediaIds: [image.id] }).expect(201)
      ).body.data;
      const { storageKey } = await prisma.media.findUniqueOrThrow({ where: { id: image.id } });

      const recalled = await api(
        lan,
        "delete",
        `/conversations/${id}/messages/${message.id}`,
      ).expect(200);
      expect(recalled.body.data).toMatchObject({ id: message.id, content: null, media: [] });
      expect(recalled.body.data.deletedAt).not.toBeNull();
      expect(await prisma.media.count({ where: { id: image.id } })).toBe(0);
      expect(onDisk(storageKey)).toBe(false);

      const seen = (await api(minh, "get", `/conversations/${id}/messages`).expect(200)).body.data;
      expect(seen[0]).toMatchObject({ id: message.id, content: null, media: [] });
      expect((await list(minh)).data[0].lastMessage).toMatchObject({ deleted: true, preview: "" });
      // Tin đã thu hồi không tính là chưa đọc
      expect(await unread(minh)).toEqual({ inbox: 0, requests: 0 });

      // Thu hồi lặp lại không lỗi
      await api(lan, "delete", `/conversations/${id}/messages/${message.id}`).expect(200);
    });

    it("người kia không thu hồi được: 403", async () => {
      const { id } = await open(lan, minh);
      const message = (await send(lan, id, { content: "Của Lan" }).expect(201)).body.data;
      const res = await api(minh, "delete", `/conversations/${id}/messages/${message.id}`).expect(
        403,
      );
      expect(res.body.error.message).toBe(MESSAGE_MESSAGES.NOT_OWN);
    });
  });

  it("tắt Đã xem thì không ai thấy của ai, số chưa đọc vẫn đúng", async () => {
    await prisma.user.update({ where: { id: minh.id }, data: { readReceipts: false } });
    const { id } = await open(lan, minh);
    await send(lan, id, { content: "Chào" }).expect(201);
    await send(minh, id, { content: "Chào lại" }).expect(201);
    await api(minh, "put", `/conversations/${id}/read`).expect(200);
    await api(lan, "put", `/conversations/${id}/read`).expect(200);

    expect((await api(lan, "get", `/conversations/${id}`)).body.data.otherLastReadAt).toBeNull();
    expect((await api(minh, "get", `/conversations/${id}`)).body.data.otherLastReadAt).toBeNull();
    expect(await unread(lan)).toEqual({ inbox: 0, requests: 0 });
  });

  it("tải tin theo con trỏ: mới nhất trước, tải lên trên bằng before, tải bù bằng after", async () => {
    const { id } = await open(lan, minh);
    const ids: string[] = [];
    for (let i = 1; i <= 5; i++) {
      ids.push(
        (await send(i % 2 ? lan : minh, id, { content: `Tin ${i}` }).expect(201)).body.data.id,
      );
    }

    const latest = (await api(lan, "get", `/conversations/${id}/messages?limit=2`).expect(200))
      .body;
    expect(latest.data.map((m: { content: string }) => m.content)).toEqual(["Tin 5", "Tin 4"]);
    expect(latest.meta).toEqual({ hasMore: true });

    const older = (
      await api(lan, "get", `/conversations/${id}/messages?before=${ids[3]}&limit=10`).expect(200)
    ).body;
    expect(older.data.map((m: { content: string }) => m.content)).toEqual([
      "Tin 3",
      "Tin 2",
      "Tin 1",
    ]);
    expect(older.meta).toEqual({ hasMore: false });

    const after = (
      await api(lan, "get", `/conversations/${id}/messages?after=${ids[2]}`).expect(200)
    ).body;
    expect(after.data.map((m: { content: string }) => m.content)).toEqual(["Tin 4", "Tin 5"]);

    await api(lan, "get", `/conversations/${id}/messages?before=a&after=b`).expect(400);
  });

  // 21 lần gửi qua HTTP: lâu hơn 5 giây mặc định khi cả bộ e2e chạy
  it("gửi quá 20 tin trong 30 giây: 429", async () => {
    const { id } = await open(lan, minh);
    for (let i = 0; i < 20; i++) await send(lan, id, { content: `Tin ${i}` }).expect(201);
    const res = await send(lan, id, { content: "Thêm" }).expect(429);
    expect(res.body.error.message).toBe(MESSAGE_MESSAGES.RATE_LIMITED);
  }, 30_000);

  it("PATCH /me đổi được ai nhắn thẳng và Đã xem", async () => {
    const res = await api(lan, "patch", "/me")
      .send({ messagePolicy: "FRIENDS", readReceipts: false })
      .expect(200);
    expect(res.body.data).toMatchObject({ messagePolicy: "FRIENDS", readReceipts: false });
    await api(lan, "patch", "/me").send({ messagePolicy: "AI_CUNG" }).expect(400);
  });
});
