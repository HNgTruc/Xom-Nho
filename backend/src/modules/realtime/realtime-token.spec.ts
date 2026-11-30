import { signRealtimeToken, verifyRealtimeToken } from "./realtime-token.js";

const SECRET = "bi-mat-dung-cho-test-it-nhat-32-ky-tu";
const NOW = 1_800_000_000;

describe("token nối Socket.IO", () => {
  const token = signRealtimeToken(SECRET, { sub: "user-1", exp: NOW + 60 });

  it("token đúng, còn hạn: trả id người dùng", () => {
    expect(verifyRealtimeToken(SECRET, token, NOW)).toBe("user-1");
  });

  it("hết hạn: null", () => {
    expect(verifyRealtimeToken(SECRET, token, NOW + 60)).toBeNull();
  });

  it("ký bằng khóa khác: null", () => {
    expect(verifyRealtimeToken("khoa-khac-cung-du-32-ky-tu-nhe-ban", token, NOW)).toBeNull();
  });

  it("sửa payload (đổi người) mà giữ chữ ký: null", () => {
    const [, sig] = token.split(".");
    const forged = Buffer.from(JSON.stringify({ sub: "admin", exp: NOW + 60 })).toString(
      "base64url",
    );
    expect(verifyRealtimeToken(SECRET, `${forged}.${sig}`, NOW)).toBeNull();
  });

  it.each([undefined, 42, "", "abc", "a.b.c", `${token}.x`, "x".repeat(600)])(
    "dữ liệu không phải token (%s): null",
    (value) => {
      expect(verifyRealtimeToken(SECRET, value, NOW)).toBeNull();
    },
  );

  it("payload đúng chữ ký nhưng thiếu trường: null", () => {
    const bad = signRealtimeToken(SECRET, { sub: "", exp: NOW + 60 });
    expect(verifyRealtimeToken(SECRET, bad, NOW)).toBeNull();
  });
});
