import type { MeRow } from "./auth.repository.js";
import { toMe } from "./auth.mapper.js";

function row(overrides: Partial<MeRow> = {}): MeRow {
  return {
    id: "lan",
    name: "Lan",
    email: "lan@test.local",
    username: "lan",
    image: null,
    avatarId: null,
    bio: null,
    role: "user",
    createdAt: new Date("2026-11-01T00:00:00.000Z"),
    coverId: null,
    location: null,
    messagePolicy: "EVERYONE",
    readReceipts: true,
    accounts: [],
    ...overrides,
  };
}

describe("toMe", () => {
  it("có tài khoản mật khẩu thì hasPassword là true", () => {
    expect(toMe(row({ accounts: [{ id: "acc" }] })).hasPassword).toBe(true);
  });

  it("chỉ đăng nhập bằng Google, GitHub thì hasPassword là false", () => {
    expect(toMe(row()).hasPassword).toBe(false);
  });

  it("không trả danh sách tài khoản ra ngoài", () => {
    expect(toMe(row({ accounts: [{ id: "acc" }] }))).not.toHaveProperty("accounts");
  });

  it("vai trò lạ trong database thì coi như hàng xóm", () => {
    expect(toMe(row({ role: "superuser" })).role).toBe("user");
  });
});
