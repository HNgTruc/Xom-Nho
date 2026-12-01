import { MEDIA_KINDS, type MediaItem } from "@xom-nho/api";

/** Nhãn cả lưới ảnh cho trình đọc màn hình: "3 ảnh, 1 video". Không có gì thì chuỗi rỗng. */
export function mediaSummary(media: readonly MediaItem[]): string {
  const videos = media.filter((item) => item.kind === MEDIA_KINDS.VIDEO).length;
  const images = media.length - videos;
  return [images > 0 ? `${images} ảnh` : null, videos > 0 ? `${videos} video` : null]
    .filter(Boolean)
    .join(", ");
}
