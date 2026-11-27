import type { NestExpressApplication } from "@nestjs/platform-express";
import request from "supertest";
import type { PrismaClient } from "../../src/generated/prisma/client.js";
import { createTestApp } from "../fixtures/app.js";
import { createTestPrisma, resetDatabase } from "../fixtures/database.js";
import { signUp } from "../fixtures/session.js";

type Account = { cookie: string; id: string };
type Method = "get" | "put" | "patch" | "delete";

/**
 * Ma trận quyền cho các route của giai đoạn 4b (hồ sơ, cài đặt, bạn bè, chặn; docs/phan-quyen.md): khách nhận 401,
 * người bị cấm nhận 403 ở mọi route; hàng xóm, cây bút, trưởng xóm dùng như nhau (vai trò không cho thêm quyền
 * gì ở đây, và không có route nào đọc, sửa hồ sơ, bạn bè, danh sách chặn của người khác).
 * Hành vi chi tiết từng route nằm ở friends, me-avatar, me-cover-location, me-posts.
 */
describe("Phân quyền hồ sơ, cài đặt, bạn bè (giai đoạn 4b)", () => {
  let app: NestExpressApplication;
  let prisma: PrismaClient;
  let lan: Account;
  let other: Account;

  const http = () => request(app.getHttpServer());

  /** Route của 4b; `:other` thay bằng id một hàng xóm khác. Route ghi gửi body rỗng: guard chạy trước pipe. */
  const routes: [Method, string][] = [
    ["get", "/me"],
    ["patch", "/me"],
    ["put", "/me/avatar"],
    ["put", "/me/cover"],
    ["delete", "/me/cover"],
    ["get", "/me/posts"],
    ["get", "/users/other"],
    ["get", "/friends"],
    ["get", "/friends/requests"],
    ["get", "/friends/requests?direction=outgoing"],
    ["put", "/friends/:other"],
    ["delete", "/friends/:other"],
    ["get", "/blocks"],
    ["put", "/blocks/:other"],
    ["delete", "/blocks/:other"],
  ];

  const call = (method: Method, path: string, cookie?: string) => {
    const req = http()[method](`/api/v1${path.replace(":other", other.id)}`);
    return cookie ? req.set("Cookie", cookie) : req;
  };

  beforeAll(async () => {
    app = await createTestApp();
    prisma = createTestPrisma();
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
    lan = await signUp(app, prisma, "lan@test.local");
    other = await signUp(app, prisma, "other@test.local");
    await prisma.user.update({ where: { id: other.id }, data: { username: "other" } });
  });

  afterAll(async () => {
    await resetDatabase(prisma);
    await prisma.$disconnect();
    await app.close();
  });

  it.each(routes)("khách gọi %s %s thì 401", async (method, path) => {
    const res = await call(method, path).expect(401);
    expect(res.body.error.code).toBe("UNAUTHORIZED");
  });

  it.each(routes)("người bị cấm gọi %s %s thì 403 kèm lý do", async (method, path) => {
    await prisma.user.update({
      where: { id: lan.id },
      data: { banned: true, banReason: "Spam" },
    });

    const res = await call(method, path, lan.cookie).expect(403);
    expect(res.body.error).toEqual({
      code: "FORBIDDEN",
      message: "Tài khoản của bạn đã bị khóa. Lý do: Spam",
    });
  });

  it("người bị cấm không để lại dấu vết: không lời mời, không lượt chặn", async () => {
    await prisma.user.update({ where: { id: lan.id }, data: { banned: true } });

    await call("put", "/friends/:other", lan.cookie).expect(403);
    await call("put", "/blocks/:other", lan.cookie).expect(403);
    expect(await prisma.friendship.count()).toBe(0);
    expect(await prisma.userBlock.count()).toBe(0);
  });

  it.each(["user", "author", "admin"])(
    "vai trò %s đọc được thông tin, bạn bè, lời mời, danh sách chặn của chính mình",
    async (role) => {
      await prisma.user.update({ where: { id: lan.id }, data: { role } });

      for (const path of ["/me", "/me/posts", "/friends", "/friends/requests", "/blocks"]) {
        await call("get", path, lan.cookie).expect(200);
      }
      const me = (await call("get", "/me", lan.cookie).expect(200)).body.data;
      expect(me).toMatchObject({ id: lan.id, role, hasPassword: true });
    },
  );

  it("trưởng xóm cũng chỉ thấy bạn bè, danh sách chặn của chính mình", async () => {
    const admin = await signUp(app, prisma, "admin@test.local", "admin");
    await call("put", "/friends/:other", lan.cookie).expect(200);
    await call("put", "/blocks/:other", lan.cookie).expect(200);

    const friends = (await call("get", "/friends/requests?direction=outgoing", admin.cookie)).body;
    const blocks = (await call("get", "/blocks", admin.cookie)).body;
    expect(friends.data).toEqual([]);
    expect(blocks.data).toEqual([]);
    // Hồ sơ người khác không lộ ai chặn ai, kể cả với trưởng xóm
    const profile = (await call("get", "/users/other", admin.cookie).expect(200)).body.data;
    expect(profile.relationship).toEqual({ status: "none", blockedByMe: false, canRequest: true });
  });
});
