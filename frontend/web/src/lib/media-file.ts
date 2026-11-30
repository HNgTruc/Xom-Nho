import {
  FILE_MESSAGES,
  IMAGE_MIME_TYPES,
  LIMITS,
  MEDIA_KINDS,
  type MediaKind,
  VIDEO_MIME_TYPES,
} from "@xom-nho/api";

/**
 * Kiểm tra file trước ở trình duyệt (backend kiểm tra lại bằng chữ ký nhị phân): loại và cỡ theo loại. Dùng cho
 * hộp soạn bài và ô soạn tin nhắn (ảnh JPG/PNG/WebP đến 5 MB, video MP4/WebM đến 25 MB).
 */
export function checkMediaFile(file: {
  type: string;
  size: number;
}): { kind: MediaKind } | { error: string } {
  if ((IMAGE_MIME_TYPES as readonly string[]).includes(file.type)) {
    return file.size > LIMITS.IMAGE_MAX_BYTES
      ? { error: FILE_MESSAGES.IMAGE_TOO_LARGE }
      : { kind: MEDIA_KINDS.IMAGE };
  }
  if ((VIDEO_MIME_TYPES as readonly string[]).includes(file.type)) {
    return file.size > LIMITS.VIDEO_MAX_BYTES
      ? { error: FILE_MESSAGES.VIDEO_TOO_LARGE }
      : { kind: MEDIA_KINDS.VIDEO };
  }
  return { error: FILE_MESSAGES.UNSUPPORTED };
}
