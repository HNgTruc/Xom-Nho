import type { Relationship } from "@xom-nho/api";
import { describe, expect, it } from "vitest";
import { canBlock, relationshipView } from "./relationship-actions";

const rel = (patch: Partial<Relationship> = {}): Relationship => ({
  status: "none",
  blockedByMe: false,
  canRequest: true,
  ...patch,
});

describe("relationshipView", () => {
  it("hồ sơ của mình: Sửa hồ sơ, không có Chặn", () => {
    const view = relationshipView(rel({ status: "self", canRequest: false }));
    expect(view).toEqual({ kind: "self" });
    expect(canBlock(view)).toBe(false);
  });

  it("chưa có quan hệ và gửi được: Kết bạn", () => {
    expect(relationshipView(rel())).toEqual({ kind: "add" });
  });

  it("không gửi được (người kia bị cấm hay chặn mình): không có nút nhưng vẫn chặn được", () => {
    const view = relationshipView(rel({ canRequest: false }));
    expect(view).toEqual({ kind: "hidden" });
    expect(canBlock(view)).toBe(true);
  });

  it("đã mời: Hủy lời mời", () => {
    expect(relationshipView(rel({ status: "outgoing", canRequest: false }))).toEqual({
      kind: "outgoing",
    });
  });

  it("được mời: Chấp nhận và Từ chối; người gửi bị cấm thì chỉ còn Từ chối", () => {
    expect(relationshipView(rel({ status: "incoming" }))).toEqual({
      kind: "incoming",
      canAccept: true,
    });
    expect(relationshipView(rel({ status: "incoming", canRequest: false }))).toEqual({
      kind: "incoming",
      canAccept: false,
    });
  });

  it("bạn bè: nút Bạn bè", () => {
    const view = relationshipView(rel({ status: "friends", canRequest: false }));
    expect(view).toEqual({ kind: "friends" });
    expect(canBlock(view)).toBe(true);
  });

  it("đang chặn: Bỏ chặn thay cho mọi nút khác, không có Chặn", () => {
    const view = relationshipView(rel({ blockedByMe: true, canRequest: false }));
    expect(view).toEqual({ kind: "blocked" });
    expect(canBlock(view)).toBe(false);
  });

  it("trạng thái lạ từ backend mới hơn: coi như chưa có quan hệ", () => {
    const status = "following" as Relationship["status"];
    expect(relationshipView(rel({ status }))).toEqual({ kind: "add" });
    expect(relationshipView(rel({ status, canRequest: false }))).toEqual({ kind: "hidden" });
  });
});
