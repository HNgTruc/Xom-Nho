import { describe, expect, it } from "vitest";
import { LIMITS } from "../constants/limits.js";
import { FILE_MESSAGES } from "../constants/messages.js";
import { checkMediaFile } from "./media-file.js";

describe("checkMediaFile", () => {
  it("ảnh, video đúng loại và cỡ: trả loại", () => {
    expect(checkMediaFile({ type: "image/webp", size: 1000 })).toEqual({ kind: "IMAGE" });
    expect(checkMediaFile({ type: "video/mp4", size: LIMITS.VIDEO_MAX_BYTES })).toEqual({
      kind: "VIDEO",
    });
  });

  it("quá cỡ: câu báo theo loại", () => {
    expect(checkMediaFile({ type: "image/png", size: LIMITS.IMAGE_MAX_BYTES + 1 })).toEqual({
      error: FILE_MESSAGES.IMAGE_TOO_LARGE,
    });
    expect(checkMediaFile({ type: "video/webm", size: LIMITS.VIDEO_MAX_BYTES + 1 })).toEqual({
      error: FILE_MESSAGES.VIDEO_TOO_LARGE,
    });
  });

  it("loại khác (GIF, PDF, không rõ): không hỗ trợ", () => {
    for (const type of ["image/gif", "application/pdf", ""]) {
      expect(checkMediaFile({ type, size: 10 })).toEqual({ error: FILE_MESSAGES.UNSUPPORTED });
    }
  });
});
