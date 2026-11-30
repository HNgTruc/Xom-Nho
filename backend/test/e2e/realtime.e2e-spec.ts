import type { AddressInfo } from "node:net";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { REALTIME_EVENTS } from "@xom-nho/api";
import { io, type Socket } from "socket.io-client";
import request from "supertest";
import type { PrismaClient } from "../../src/generated/prisma/client.js";
import { createTestApp } from "../fixtures/app.js";
import { createTestPrisma, resetDatabase } from "../fixtures/database.js";
import { signUp } from "../fixtures/session.js";

type Account = { cookie: string; id: string };

/**
 * Socket.IO (ADR 0006, docs/api.md mục "Sự kiện thời gian thực"): token nối, từ chối khi bắt tay, sự kiện tin
 * nhắn tới đúng người, "đang gõ", ngắt khi bị cấm.
 */
describe("Sự kiện thời gian thực (Socket.IO)", () => {
  let app: NestExpressApplication;
  let prisma: PrismaClient;
  let baseUrl: string;
  let lan: Account;
  let minh: Account;
  let khoa: Account;
  let admin: Account;
  const sockets: Socket[] = [];

  const api = (who: Account | null, method: "get" | "put" | "post", path: string) => {
    const req = request(app.getHttpServer())[method](`/api/v1${path}`);
    return who ? req.set("Cookie", who.cookie) : req;
  };
  const tokenFor = async (who: Account): Promise<string> =>
    (await api(who, "post", "/realtime/token").expect(200)).body.data.token;

  /** Nối socket, trả khi đã nối hoặc ném lỗi bắt tay. */
  const connectWith = (auth: Record<string, unknown>): Promise<Socket> =>
    new Promise((resolve, reject) => {
      const socket = io(baseUrl, {
        auth,
        transports: ["websocket"],
        forceNew: true,
        reconnection: false,
      });
      sockets.push(socket);
      socket.once("connect", () => resolve(socket));
      socket.once("connect_error", (error) => reject(error));
    });
  const connect = async (who: Account) => connectWith({ token: await tokenFor(who) });

  /** Chờ một sự kiện; quá hạn thì ném lỗi. */
  const nextEvent = <T>(socket: Socket, event: string, timeoutMs = 2000): Promise<T> =>
    new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`Không nhận được ${event}`)), timeoutMs);
      socket.once(event, (payload: T) => {
        clearTimeout(timer);
        resolve(payload);
      });
    });
  /** Đảm bảo KHÔNG nhận sự kiện trong một khoảng ngắn. */
  const noEvent = (socket: Socket, event: string, waitMs = 400): Promise<void> =>
    new Promise((resolve, reject) => {
      const onEvent = () => reject(new Error(`Không được nhận ${event}`));
      socket.once(event, onEvent);
      setTimeout(() => {
        socket.off(event, onEvent);
        resolve();
      }, waitMs);
    });

  const open = async (who: Account, other: Account): Promise<string> =>
    (await api(who, "put", `/conversations/with/${other.id}`).expect(200)).body.data.id;

  beforeAll(async () => {
    app = await createTestApp();
    await app.listen(0, "127.0.0.1");
    baseUrl = `http://127.0.0.1:${(app.getHttpServer().address() as AddressInfo).port}`;
    prisma = createTestPrisma();
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
    lan = await signUp(app, prisma, "lan@test.local");
    minh = await signUp(app, prisma, "minh@test.local");
    khoa = await signUp(app, prisma, "khoa@test.local", "author");
    admin = await signUp(app, prisma, "admin@test.local", "admin");
  });

  afterEach(() => {
    for (const socket of sockets.splice(0)) socket.disconnect();
  });

  afterAll(async () => {
    await resetDatabase(prisma);
    await prisma.$disconnect();
    await app.close();
  });

  it("khách không lấy được token; token có hạn 60 giây", async () => {
    await api(null, "post", "/realtime/token").expect(401);
    const res = await api(lan, "post", "/realtime/token").expect(200);
    const ttl = new Date(res.body.data.expiresAt).getTime() - Date.now();
    expect(ttl).toBeGreaterThan(50_000);
    expect(ttl).toBeLessThanOrEqual(60_000);
  });

  it("bắt tay không có token, token giả hay cookie thay token: bị từ chối", async () => {
    await expect(connectWith({})).rejects.toThrow("UNAUTHORIZED");
    await expect(connectWith({ token: "abc.def" })).rejects.toThrow("UNAUTHORIZED");
    await expect(connectWith({ token: lan.cookie })).rejects.toThrow("UNAUTHORIZED");
  });

  it("gửi tin: cả hai người nhận message:new, người ngoài không nhận", async () => {
    const [lanSocket, minhSocket, khoaSocket] = await Promise.all([
      connect(lan),
      connect(minh),
      connect(khoa),
    ]);
    const conversationId = await open(lan, minh);

    const toMinh = nextEvent<{ conversationId: string; message: { content: string } }>(
      minhSocket,
      REALTIME_EVENTS.MESSAGE_NEW,
    );
    const toLan = nextEvent(lanSocket, REALTIME_EVENTS.MESSAGE_NEW);
    const notKhoa = noEvent(khoaSocket, REALTIME_EVENTS.MESSAGE_NEW);
    const sent = await api(lan, "post", `/conversations/${conversationId}/messages`)
      .send({ content: "Chào Minh" })
      .expect(201);

    expect(await toMinh).toMatchObject({
      conversationId,
      message: { id: sent.body.data.id, content: "Chào Minh" },
    });
    await toLan;
    await notKhoa;
  });

  it("đọc tin: người kia nhận message:read; một bên tắt Đã xem thì không", async () => {
    const lanSocket = await connect(lan);
    const conversationId = await open(lan, minh);
    await api(lan, "post", `/conversations/${conversationId}/messages`)
      .send({ content: "Chào" })
      .expect(201);

    const read = nextEvent<{ userId: string }>(lanSocket, REALTIME_EVENTS.MESSAGE_READ);
    await api(minh, "put", `/conversations/${conversationId}/read`).expect(200);
    expect(await read).toMatchObject({ conversationId, userId: minh.id });

    await prisma.user.update({ where: { id: minh.id }, data: { readReceipts: false } });
    const none = noEvent(lanSocket, REALTIME_EVENTS.MESSAGE_READ);
    await api(minh, "put", `/conversations/${conversationId}/read`).expect(200);
    await none;
  });

  it("thu hồi: cả hai nhận message:deleted", async () => {
    const minhSocket = await connect(minh);
    const conversationId = await open(lan, minh);
    const sent = await api(lan, "post", `/conversations/${conversationId}/messages`)
      .send({ content: "Gửi nhầm" })
      .expect(201);

    const deleted = nextEvent(minhSocket, REALTIME_EVENTS.MESSAGE_DELETED);
    await request(app.getHttpServer())
      .delete(`/api/v1/conversations/${conversationId}/messages/${sent.body.data.id}`)
      .set("Cookie", lan.cookie)
      .expect(200);
    expect(await deleted).toEqual({ conversationId, messageId: sent.body.data.id });
  });

  it("đang gõ: người kia nhận; người ngoài gửi typing cho cuộc trò chuyện của người khác thì bị bỏ qua", async () => {
    const [lanSocket, minhSocket, khoaSocket] = await Promise.all([
      connect(lan),
      connect(minh),
      connect(khoa),
    ]);
    const conversationId = await open(lan, minh);

    const typing = nextEvent(minhSocket, REALTIME_EVENTS.TYPING);
    const notSelf = noEvent(lanSocket, REALTIME_EVENTS.TYPING);
    lanSocket.emit(REALTIME_EVENTS.TYPING, { conversationId });
    expect(await typing).toEqual({ conversationId, userId: lan.id });
    await notSelf;

    const fromOutsider = noEvent(minhSocket, REALTIME_EVENTS.TYPING);
    khoaSocket.emit(REALTIME_EVENTS.TYPING, { conversationId });
    khoaSocket.emit(REALTIME_EVENTS.TYPING, { conversationId: { bad: true } });
    await fromOutsider;
  });

  it("cuộc trò chuyện còn trong Tin nhắn chờ của người nhận: không báo đang gõ (chốt 2026-11-30)", async () => {
    await prisma.user.update({ where: { id: minh.id }, data: { messagePolicy: "FRIENDS" } });
    const [khoaSocket, minhSocket] = await Promise.all([connect(khoa), connect(minh)]);
    const conversationId = await open(khoa, minh);
    await api(khoa, "post", `/conversations/${conversationId}/messages`)
      .send({ content: "Chào bạn" })
      .expect(201);

    const none = noEvent(minhSocket, REALTIME_EVENTS.TYPING);
    khoaSocket.emit(REALTIME_EVENTS.TYPING, { conversationId });
    await none;
  });

  it("bị cấm: kết nối đang mở bị ngắt, token lấy trước đó không nối lại được", async () => {
    const token = await tokenFor(minh);
    const minhSocket = await connectWith({ token });

    const disconnected = nextEvent<string>(minhSocket, "disconnect");
    await api(admin, "post", `/admin/users/${minh.id}/ban`).send({ reason: "Spam" }).expect(200);
    expect(await disconnected).toBe("io server disconnect");

    await expect(connectWith({ token })).rejects.toThrow("UNAUTHORIZED");
  });
});
