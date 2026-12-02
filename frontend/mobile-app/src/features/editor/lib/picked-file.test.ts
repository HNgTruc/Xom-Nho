import { FILE_MESSAGES, LIMITS } from "@xom-nho/api";
import { describe, expect, it } from "vitest";
import { toPickedFile } from "./picked-file";

describe("toPickedFile", () => {
  it("ảnh JPG có đủ thông tin: giữ tên, MIME, loại ảnh", () => {
    expect(
      toPickedFile({
        uri: "file:///cache/ImagePicker/a1.jpg",
        fileName: "IMG_0001.jpg",
        mimeType: "image/jpeg",
        fileSize: 2_000_000,
        type: "image",
      }),
    ).toEqual({
      file: { uri: "file:///cache/ImagePicker/a1.jpg", name: "IMG_0001.jpg", type: "image/jpeg" },
      kind: "IMAGE",
      error: undefined,
    });
  });

  it("thiếu MIME và tên: đoán theo đuôi trong uri, tên lấy từ cuối uri", () => {
    const picked = toPickedFile({ uri: "file:///data/user/0/cache/Video%20b%C3%A9.mp4" });
    expect(picked.file).toEqual({
      uri: "file:///data/user/0/cache/Video%20b%C3%A9.mp4",
      name: "Video bé.mp4",
      type: "video/mp4",
    });
    expect(picked.kind).toBe("VIDEO");
    expect(picked.error).toBeUndefined();
  });

  it("MIME viết hoa vẫn nhận", () => {
    expect(toPickedFile({ uri: "file:///x.png", mimeType: "IMAGE/PNG" }).file.type).toBe(
      "image/png",
    );
  });

  it("ảnh quá 5 MB: báo lỗi, vẫn là ô ảnh", () => {
    const picked = toPickedFile({
      uri: "file:///big.jpg",
      mimeType: "image/jpeg",
      fileSize: LIMITS.IMAGE_MAX_BYTES + 1,
    });
    expect(picked).toMatchObject({ kind: "IMAGE", error: FILE_MESSAGES.IMAGE_TOO_LARGE });
  });

  it("video quá 25 MB: báo lỗi video", () => {
    const picked = toPickedFile({
      uri: "file:///long.mp4",
      mimeType: "video/mp4",
      fileSize: LIMITS.VIDEO_MAX_BYTES + 1,
      type: "video",
    });
    expect(picked).toMatchObject({ kind: "VIDEO", error: FILE_MESSAGES.VIDEO_TOO_LARGE });
  });

  it("video MOV, ảnh HEIC, GIF: báo không hỗ trợ, giữ đúng loại ô", () => {
    expect(
      toPickedFile({ uri: "file:///clip.mov", mimeType: "video/quicktime", type: "video" }),
    ).toMatchObject({ kind: "VIDEO", error: FILE_MESSAGES.UNSUPPORTED });
    expect(toPickedFile({ uri: "file:///IMG_2.HEIC" })).toMatchObject({
      kind: "IMAGE",
      error: FILE_MESSAGES.UNSUPPORTED,
    });
    expect(toPickedFile({ uri: "file:///a.gif", type: "image" }).error).toBe(
      FILE_MESSAGES.UNSUPPORTED,
    );
  });

  it("không biết cỡ: để backend kiểm tra", () => {
    expect(toPickedFile({ uri: "file:///a.webp", fileSize: null }).error).toBeUndefined();
  });

  it("không đoán được loại: gửi application/octet-stream và báo không hỗ trợ", () => {
    const picked = toPickedFile({ uri: "content://media/external/42" });
    expect(picked.file.type).toBe("application/octet-stream");
    expect(picked.error).toBe(FILE_MESSAGES.UNSUPPORTED);
  });
});
