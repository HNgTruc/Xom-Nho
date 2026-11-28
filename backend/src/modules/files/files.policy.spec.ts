import type { SessionUser } from "../../common/types/session-user.js";
import { FilesPolicy } from "./files.policy.js";

const user = (id: string, role = "user"): SessionUser =>
  ({ id, role, banned: false, name: id, email: `${id}@test.local` }) as SessionUser;

describe("FilesPolicy.canView", () => {
  const published = {
    ownerId: "lan",
    purpose: "POST" as const,
    post: { status: "PUBLISHED" as const },
  };
  const unattached = { ownerId: "lan", purpose: "POST" as const, post: null };
  const archived = {
    ownerId: "lan",
    purpose: "POST" as const,
    post: { status: "ARCHIVED" as const },
  };
  const avatar = { ownerId: "lan", purpose: "AVATAR" as const, post: null };
  const cover = { ownerId: "lan", purpose: "COVER" as const, post: null };
  const message = { ownerId: "lan", purpose: "MESSAGE" as const, post: null };

  it("file tin nhắn chưa gửi: người tải lên xem được, trưởng xóm và người khác thì không", () => {
    expect(FilesPolicy.canView(user("lan"), message)).toBe(true);
    expect(FilesPolicy.canView(user("minh"), message)).toBe(false);
    expect(FilesPolicy.canView(user("truongxom", "admin"), message)).toBe(false);
  });

  it("file tin nhắn đã gửi: chỉ hai người trong cuộc trò chuyện, kể cả khi người tải lên là người kia", () => {
    const sent = { ...message, conversationMemberIds: ["lan", "minh"] };
    expect(FilesPolicy.canView(user("lan"), sent)).toBe(true);
    expect(FilesPolicy.canView(user("minh"), sent)).toBe(true);
    expect(FilesPolicy.canView(user("khoa"), sent)).toBe(false);
    expect(FilesPolicy.canView(user("truongxom", "admin"), sent)).toBe(false);
  });

  it.each(["user", "author", "admin"])("file trong bài đã đăng: %s nào cũng xem được", (role) => {
    expect(FilesPolicy.canView(user("minh", role), published)).toBe(true);
  });

  it("file chưa gắn bài: chỉ người tải lên xem", () => {
    expect(FilesPolicy.canView(user("lan"), unattached)).toBe(true);
    expect(FilesPolicy.canView(user("minh"), unattached)).toBe(false);
    expect(FilesPolicy.canView(user("minh", "author"), unattached)).toBe(false);
  });

  it("trưởng xóm xem được file chưa gắn bài và file của bài đã ẩn", () => {
    expect(FilesPolicy.canView(user("admin1", "admin"), unattached)).toBe(true);
    expect(FilesPolicy.canView(user("admin1", "admin"), archived)).toBe(true);
  });

  it("bài đã ẩn: hàng xóm khác không xem được, chủ bài vẫn xem", () => {
    expect(FilesPolicy.canView(user("minh"), archived)).toBe(false);
    expect(FilesPolicy.canView(user("lan"), archived)).toBe(true);
  });

  it.each(["user", "author", "admin"])(
    "ảnh đại diện của người khác: %s nào cũng xem được",
    (role) => {
      expect(FilesPolicy.canView(user("minh", role), avatar)).toBe(true);
    },
  );

  it.each(["user", "author", "admin"])(
    "ảnh bìa hồ sơ của người khác: %s nào cũng xem được",
    (role) => {
      expect(FilesPolicy.canView(user("minh", role), cover)).toBe(true);
    },
  );
});
