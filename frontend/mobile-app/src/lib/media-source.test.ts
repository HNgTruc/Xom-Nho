import { describe, expect, it } from "vitest";
import { withSessionCookie } from "./media-source";

const backend = "http://192.168.1.9:4000";
const cookie = "better-auth.session_token=abc";

describe("withSessionCookie", () => {
  it("file trên backend: gắn cookie phiên", () => {
    expect(withSessionCookie(`${backend}/api/v1/files/m1`, backend, cookie)).toEqual({
      uri: `${backend}/api/v1/files/m1`,
      headers: { cookie },
    });
  });

  it("ảnh đại diện từ Google, GitHub: không gắn cookie", () => {
    const google = "https://lh3.googleusercontent.com/a/anh";
    expect(withSessionCookie(google, backend, cookie)).toEqual({ uri: google });
  });

  it("khác cổng hay khác giao thức với backend: không gắn cookie", () => {
    expect(withSessionCookie("http://192.168.1.9:8081/x.png", backend, cookie)).toEqual({
      uri: "http://192.168.1.9:8081/x.png",
    });
    expect(withSessionCookie("https://192.168.1.9:4000/x.png", backend, cookie)).toEqual({
      uri: "https://192.168.1.9:4000/x.png",
    });
  });

  it("chưa có cookie hay đường dẫn hỏng: trả đường dẫn trơn, không lỗi", () => {
    expect(withSessionCookie(`${backend}/api/v1/files/m1`, backend, null)).toEqual({
      uri: `${backend}/api/v1/files/m1`,
    });
    expect(withSessionCookie("khong-phai-url", backend, cookie)).toEqual({
      uri: "khong-phai-url",
    });
  });
});
