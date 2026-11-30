import type { ConversationItem, MessageItem } from "@xom-nho/api";
import { describe, expect, it } from "vitest";
import { mergeMessages, previewText, recallMessage, seenMessageId } from "./chat-messages";

function message(id: string, senderId: string, createdAt: string, content = id): MessageItem {
  return {
    id,
    conversationId: "c1",
    senderId,
    content,
    media: [],
    createdAt,
    deletedAt: null,
  };
}

const m1 = message("a1", "lan", "2026-11-30T10:00:00.000Z");
const m2 = message("b2", "minh", "2026-11-30T10:01:00.000Z");
const m3 = message("c3", "lan", "2026-11-30T10:02:00.000Z");

describe("mergeMessages", () => {
  it("gộp không lặp, xếp cũ trước", () => {
    expect(mergeMessages([m3, m1], [m2, m3]).map((m) => m.id)).toEqual(["a1", "b2", "c3"]);
  });

  it("bản đến sau thay bản cũ cùng id", () => {
    const recalled = { ...m2, content: null, deletedAt: "2026-11-30T11:00:00.000Z" };
    expect(mergeMessages([m1, m2], [recalled])[1]).toEqual(recalled);
  });

  it("cùng giờ thì xếp theo id", () => {
    const x = message("b", "lan", m1.createdAt);
    const y = message("a", "lan", m1.createdAt);
    expect(mergeMessages([x], [y]).map((m) => m.id)).toEqual(["a", "b"]);
  });
});

describe("recallMessage", () => {
  it("bỏ chữ và file, giữ chỗ; tin đã thu hồi giữ mốc cũ", () => {
    const withMedia = { ...m1, media: [{ id: "f" } as MessageItem["media"][number]] };
    const [recalled] = recallMessage([withMedia], "a1", "2026-11-30T12:00:00.000Z");
    expect(recalled).toMatchObject({
      content: null,
      media: [],
      deletedAt: "2026-11-30T12:00:00.000Z",
    });
    expect(recallMessage([recalled!], "a1", "khác")[0]?.deletedAt).toBe("2026-11-30T12:00:00.000Z");
  });
});

describe("seenMessageId", () => {
  it("người kia đọc sau tin cuối của mình: Đã xem dưới tin đó", () => {
    expect(seenMessageId([m1, m2, m3], "lan", "2026-11-30T10:02:00.000Z")).toBe("c3");
  });

  it("người kia mới đọc tới tin trước: không hiện (chỉ hiện dưới tin cuối của mình)", () => {
    expect(seenMessageId([m1, m2, m3], "lan", "2026-11-30T10:01:30.000Z")).toBeNull();
  });

  it("tắt Đã xem (null) hoặc mình chưa gửi gì: không hiện", () => {
    expect(seenMessageId([m1, m3], "lan", null)).toBeNull();
    expect(seenMessageId([m2], "lan", "2026-11-30T12:00:00.000Z")).toBeNull();
  });
});

describe("previewText", () => {
  const item = (lastMessage: ConversationItem["lastMessage"]) =>
    ({ id: "c1", lastMessage }) as ConversationItem;
  const base = { senderId: "minh", createdAt: m1.createdAt, hasMedia: false, deleted: false };

  it("tin của mình có tiền tố Bạn", () => {
    expect(previewText(item({ ...base, senderId: "lan", preview: "Chào" }), "lan")).toBe(
      "Bạn: Chào",
    );
  });

  it("chỉ có file, đã thu hồi", () => {
    expect(previewText(item({ ...base, preview: "", hasMedia: true }), "lan")).toBe(
      "Đã gửi ảnh, video",
    );
    expect(previewText(item({ ...base, preview: "", deleted: true }), "lan")).toBe(
      "Tin nhắn đã thu hồi",
    );
  });
});
