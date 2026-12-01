import type { NestExpressApplication } from "@nestjs/platform-express";
import request from "supertest";
import type { PrismaClient } from "../../src/generated/prisma/client.js";
import { createTestApp } from "../fixtures/app.js";
import { createTestPrisma, resetDatabase } from "../fixtures/database.js";
import { signUp } from "../fixtures/session.js";

type Account = { cookie: string; id: string };

/**
 * Thông báo (docs/tinh-nang.md mục 6, docs/api.md mục "Thông báo"): tạo khi bình luận, thích (gộp theo bài), kết
 * bạn, trưởng xóm ẩn bài; không tạo cho hành động của chính mình; bài, bình luận đã ẩn hay xóa thì không hiện.
 */
describe("Thông báo (/api/v1/notifications)", () => {
  let app: NestExpressApplication;
  let prisma: PrismaClient;
  let lan: Account;
  let minh: Account;
  let khoa: Account;
  let admin: Account;
  let postId: string;

  const api = (who: Account | null, method: "get" | "put" | "post" | "delete", path: string) => {
    const req = request(app.getHttpServer())[method](`/api/v1${path}`);
    return who ? req.set("Cookie", who.cookie) : req;
  };
  const list = async (who: Account) =>
    (await api(who, "get", "/notifications").expect(200)).body.data as {
      id: string;
      type: string;
      actor: { id: string } | null;
      actorCount: number;
      post: { id: string; label: string } | null;
      reason: string | null;
      deletedPostLabel: string | null;
      readAt: string | null;
    }[];
  const unread = async (who: Account) =>
    (await api(who, "get", "/notifications/unread").expect(200)).body.data.count as number;
  const comment = (who: Account, body: Record<string, unknown>) =>
    api(who, "post", `/posts/${postId}/comments`).send(body).expect(201);

  async function createPost(authorId: string, slug: string) {
    const category = await prisma.category.findFirstOrThrow();
    const post = await prisma.post.create({
      data: {
        title: "Chợ phiên",
        slug,
        excerpt: "Chợ phiên sáng nay",
        content: "Chợ phiên sáng nay",
        contentFormat: "PLAIN",
        searchText: "",
        status: "PUBLISHED",
        authorId,
        categoryId: category.id,
        publishedAt: new Date(),
      },
    });
    return post.id;
  }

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
    await prisma.category.create({ data: { name: "Đời sống", slug: "doi-song" } });
    postId = await createPost(lan.id, "cho-phien");
  });

  afterAll(async () => {
    await resetDatabase(prisma);
    await prisma.$disconnect();
    await app.close();
  });

  it("khách: 401 ở mọi route", async () => {
    await api(null, "get", "/notifications").expect(401);
    await api(null, "get", "/notifications/unread").expect(401);
    await api(null, "put", "/notifications/read").expect(401);
  });

  it("bình luận bài: chủ bài nhận; trả lời: người viết bình luận gốc nhận; tự bình luận bài mình: không", async () => {
    const root = await comment(minh, { content: "Mai đi không?" });
    await comment(lan, { content: "Đi chứ", parentId: root.body.data.id });
    await comment(khoa, { content: "Cho đi với", parentId: root.body.data.id });

    const forLan = await list(lan);
    expect(forLan.map((n) => [n.type, n.actor?.id])).toEqual([
      ["POST_COMMENT", khoa.id],
      ["POST_COMMENT", minh.id],
    ]);
    expect(forLan[0]?.post).toMatchObject({ id: postId, label: "Chợ phiên" });

    const forMinh = await list(minh);
    expect(forMinh.map((n) => [n.type, n.actor?.id])).toEqual([
      ["COMMENT_REPLY", khoa.id],
      ["COMMENT_REPLY", lan.id],
    ]);
    expect(await unread(lan)).toBe(2);
  });

  it("thích: gộp một dòng theo bài, đếm người thích; tự thích không tính; bỏ hết thì gỡ", async () => {
    await api(lan, "put", `/posts/${postId}/like`).expect(200);
    expect(await list(lan)).toEqual([]);

    await api(minh, "put", `/posts/${postId}/like`).expect(200);
    await api(khoa, "put", `/posts/${postId}/like`).expect(200);
    let rows = await list(lan);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ type: "POST_LIKE", actorCount: 2, actor: { id: khoa.id } });

    // Đọc rồi có người thích thêm thì thành chưa đọc lại
    await api(lan, "put", "/notifications/read").expect(200);
    expect(await unread(lan)).toBe(0);
    await api(khoa, "delete", `/posts/${postId}/like`).expect(200);
    expect((await list(lan))[0]).toMatchObject({ actorCount: 1, actor: { id: minh.id } });
    await api(khoa, "put", `/posts/${postId}/like`).expect(200);
    expect(await unread(lan)).toBe(1);

    await api(minh, "put", `/posts/${postId}/dislike`).expect(200);
    await api(khoa, "delete", `/posts/${postId}/like`).expect(200);
    rows = await list(lan);
    expect(rows).toEqual([]);
  });

  it("kết bạn: người nhận có thông báo lời mời; chấp nhận thì người mời được báo, lời mời biến mất", async () => {
    await api(minh, "put", `/friends/${lan.id}`).expect(200);
    expect((await list(lan)).map((n) => n.type)).toEqual(["FRIEND_REQUEST"]);

    await api(lan, "put", `/friends/${minh.id}`).expect(200);
    expect(await list(lan)).toEqual([]);
    expect((await list(minh)).map((n) => [n.type, n.actor?.id])).toEqual([
      ["FRIEND_ACCEPT", lan.id],
    ]);
  });

  it("hủy lời mời: thông báo lời mời của người kia biến mất", async () => {
    await api(minh, "put", `/friends/${lan.id}`).expect(200);
    await api(minh, "delete", `/friends/${lan.id}`).expect(200);
    expect(await list(lan)).toEqual([]);
  });

  it("trưởng xóm ẩn bài: tác giả nhận POST_HIDDEN kèm lý do (không biết ai ẩn); thông báo bình luận của bài ẩn đi", async () => {
    await comment(minh, { content: "Hay quá" });
    await api(admin, "post", `/admin/posts/${postId}/archive`)
      .send({ reason: "Trùng bài" })
      .expect(200);

    const rows = await list(lan);
    expect(rows.map((n) => n.type)).toEqual(["POST_HIDDEN"]);
    expect(rows[0]).toMatchObject({ actor: null, reason: "Trùng bài" });
    expect(await unread(lan)).toBe(1);

    await api(admin, "post", `/admin/posts/${postId}/restore`).expect(200);
    expect((await list(lan)).map((n) => n.type)).toEqual([
      "POST_RESTORED",
      "POST_HIDDEN",
      "POST_COMMENT",
    ]);
  });

  it("bình luận bị ẩn: thông báo về bình luận đó không hiện, người viết nhận COMMENT_HIDDEN", async () => {
    const created = await comment(minh, { content: "Quảng cáo" });
    await api(admin, "post", `/admin/comments/${created.body.data.id}/hide`).expect(200);

    expect(await list(lan)).toEqual([]);
    expect((await list(minh)).map((n) => n.type)).toEqual(["COMMENT_HIDDEN"]);
  });

  it("bài bị xóa: thông báo của bài xóa theo", async () => {
    await comment(minh, { content: "Hay quá" });
    await api(lan, "delete", `/posts/${postId}`).expect(204);
    expect(await list(lan)).toEqual([]);
  });

  it("trưởng xóm xóa bài: thông báo cũ của bài mất, tác giả nhận POST_DELETED có tên bài, không lý do", async () => {
    await comment(minh, { content: "Hay quá" });
    await api(admin, "delete", `/admin/posts/${postId}`).expect(204);

    const items = await list(lan);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      type: "POST_DELETED",
      actor: null,
      post: null,
      deletedPostLabel: "Chợ phiên",
      reason: null,
      readAt: null,
    });
    expect(await unread(lan)).toBe(1);
  });

  it("trưởng xóm xóa bài của chính mình: không có thông báo", async () => {
    const ownPostId = await createPost(admin.id, "bai-truong-xom");
    await api(admin, "delete", `/admin/posts/${ownPostId}`).expect(204);
    expect(await list(admin)).toEqual([]);
  });

  it("tác giả tự xóa bài qua route thường: không có POST_DELETED", async () => {
    await api(lan, "delete", `/posts/${postId}`).expect(204);
    expect(await unread(lan)).toBe(0);
  });

  it("đánh dấu đã đọc: từng cái, tất cả; không đụng được thông báo của người khác", async () => {
    await comment(minh, { content: "Một" });
    await comment(khoa, { content: "Hai" });
    const [first] = await list(lan);

    await api(minh, "put", `/notifications/${first!.id}/read`).expect(200);
    expect(await unread(lan)).toBe(2);

    await api(lan, "put", `/notifications/${first!.id}/read`).expect(200);
    expect(await unread(lan)).toBe(1);
    expect((await list(lan))[0]?.readAt).not.toBeNull();

    await api(lan, "put", "/notifications/read").expect(200);
    expect(await unread(lan)).toBe(0);
  });

  it("tải tiếp theo con trỏ before: không trùng, hết thì hasMore false", async () => {
    for (const who of [minh, khoa, admin]) await comment(who, { content: "Chào" });
    // Bình luận cách nhau 10 giây mới gửi được tiếp (giới hạn tần suất) nên đổi giờ thông báo thay vì chờ
    const first = await api(lan, "get", "/notifications?limit=2").expect(200);
    expect(first.body.data).toHaveLength(2);
    expect(first.body.meta.hasMore).toBe(true);

    const next = await api(
      lan,
      "get",
      `/notifications?limit=2&before=${first.body.data[1].id}`,
    ).expect(200);
    expect(next.body.data).toHaveLength(1);
    expect(next.body.meta.hasMore).toBe(false);
    expect(next.body.data[0].id).not.toBe(first.body.data[0].id);
  });
});
