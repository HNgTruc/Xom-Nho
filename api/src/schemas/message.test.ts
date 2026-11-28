import { describe, expect, it } from "vitest";
import { LIMITS } from "../constants/limits.js";
import { MESSAGE_MESSAGES } from "../constants/messages.js";
import {
  listConversationsQuerySchema,
  listMessagesQuerySchema,
  sendMessageSchema,
} from "./message.js";

describe("sendMessageSchema", () => {
  it("cắt khoảng trắng hai đầu, giữ xuống dòng ở giữa và chữ có dấu", () => {
    const result = sendMessageSchema.parse({ content: "  Chào Lan Anh\nđi cà phê không?  " });
    expect(result).toEqual({ content: "Chào Lan Anh\nđi cà phê không?", mediaIds: [] });
  });

  it("chỉ có file thì content là null", () => {
    expect(sendMessageSchema.parse({ content: "   ", mediaIds: ["f1"] })).toEqual({
      content: null,
      mediaIds: ["f1"],
    });
  });

  it("không chữ, không file thì báo ở ô nội dung", () => {
    const issue = sendMessageSchema.safeParse({ content: " \n " }).error?.issues[0];
    expect(issue?.path).toEqual(["content"]);
    expect(issue?.message).toBe(MESSAGE_MESSAGES.EMPTY);
    expect(sendMessageSchema.safeParse({}).success).toBe(false);
  });

  it("dài quá 5000 ký tự thì báo lỗi; đúng 5000 thì được", () => {
    expect(sendMessageSchema.safeParse({ content: "đ".repeat(LIMITS.MESSAGE_MAX) }).success).toBe(
      true,
    );
    expect(
      sendMessageSchema.safeParse({ content: "đ".repeat(LIMITS.MESSAGE_MAX + 1) }).error?.issues[0]
        ?.message,
    ).toBe(MESSAGE_MESSAGES.TOO_LONG);
  });

  it("tối đa 4 file, không trùng, id đúng dạng", () => {
    expect(sendMessageSchema.safeParse({ mediaIds: ["a", "b", "c", "d"] }).success).toBe(true);
    expect(sendMessageSchema.safeParse({ mediaIds: ["a", "b", "c", "d", "e"] }).success).toBe(
      false,
    );
    expect(sendMessageSchema.safeParse({ mediaIds: ["a", "a"] }).success).toBe(false);
    expect(sendMessageSchema.safeParse({ mediaIds: ["../x"] }).success).toBe(false);
  });
});

describe("listMessagesQuerySchema", () => {
  it("mặc định 30 tin, không con trỏ", () => {
    expect(listMessagesQuerySchema.parse({})).toEqual({ limit: LIMITS.MESSAGES_PAGE_SIZE });
  });

  it("nhận before hoặc after, không nhận cả hai", () => {
    expect(listMessagesQuerySchema.parse({ after: "m1", limit: "100" })).toEqual({
      after: "m1",
      limit: 100,
    });
    expect(listMessagesQuerySchema.safeParse({ before: "m1", after: "m2" }).success).toBe(false);
  });

  it("tối đa 100 tin một lần", () => {
    expect(listMessagesQuerySchema.safeParse({ limit: "101" }).success).toBe(false);
  });
});

describe("listConversationsQuerySchema", () => {
  it("mặc định hộp chính, 20 cuộc một trang", () => {
    expect(listConversationsQuerySchema.parse({})).toEqual({
      folder: "inbox",
      page: 1,
      pageSize: LIMITS.CONVERSATIONS_PAGE_SIZE,
    });
  });

  it("hộp lạ thì lỗi", () => {
    expect(listConversationsQuerySchema.safeParse({ folder: "spam" }).success).toBe(false);
  });
});
