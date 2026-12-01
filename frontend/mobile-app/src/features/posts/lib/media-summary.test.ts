import type { MediaItem } from "@xom-nho/api";
import { describe, expect, it } from "vitest";
import { mediaSummary } from "./media-summary";

const image = (id: string): MediaItem => ({ id, kind: "IMAGE", mimeType: "image/jpeg" });
const video = (id: string): MediaItem => ({ id, kind: "VIDEO", mimeType: "video/mp4" });

describe("mediaSummary", () => {
  it("đếm ảnh và video", () => {
    expect(mediaSummary([image("a"), image("b"), video("c")])).toBe("2 ảnh, 1 video");
  });

  it("chỉ có một loại thì chỉ nói loại đó", () => {
    expect(mediaSummary([image("a")])).toBe("1 ảnh");
    expect(mediaSummary([video("a"), video("b")])).toBe("2 video");
  });

  it("không có gì thì chuỗi rỗng", () => {
    expect(mediaSummary([])).toBe("");
  });
});
