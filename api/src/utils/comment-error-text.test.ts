import { describe, expect, it } from "vitest";
import { ApiError } from "../api-client/api-error.js";
import { ERROR_MESSAGES } from "../constants/messages.js";
import { commentErrorText } from "./comment-error-text.js";

describe("commentErrorText", () => {
  it("ưu tiên lỗi của ô nội dung, rồi ô trả lời, rồi câu chung của backend", () => {
    const withContent = new ApiError(400, {
      code: "VALIDATION_ERROR",
      message: "Sai",
      fields: { content: "Viết vài chữ rồi hãy gửi nhé." },
    });
    expect(commentErrorText(withContent)).toBe("Viết vài chữ rồi hãy gửi nhé.");
    const withParent = new ApiError(400, {
      code: "VALIDATION_ERROR",
      message: "Sai",
      fields: { parentId: "Bình luận bạn đang trả lời không còn nữa." },
    });
    expect(commentErrorText(withParent)).toBe("Bình luận bạn đang trả lời không còn nữa.");
    expect(
      commentErrorText(new ApiError(429, { code: "RATE_LIMITED", message: "Từ từ thôi" })),
    ).toBe("Từ từ thôi");
  });

  it("lỗi không phải của backend (mất mạng): câu chung, không lộ chi tiết", () => {
    expect(commentErrorText(new TypeError("Network request failed"))).toBe(
      ERROR_MESSAGES.INTERNAL_ERROR,
    );
  });
});
