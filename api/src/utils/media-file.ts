import { LIMITS } from "../constants/limits.js";
import {
  IMAGE_MIME_TYPES,
  MEDIA_KINDS,
  type MediaKind,
  VIDEO_MIME_TYPES,
} from "../constants/media.js";
import { FILE_MESSAGES } from "../constants/messages.js";

/**
 * Kiểm tra file trước khi tải lên, ở trình duyệt hay trên app (backend kiểm tra lại bằng chữ ký nhị phân): loại
 * theo MIME và cỡ theo loại (ảnh JPG/PNG/WebP đến 5 MB, video MP4/WebM đến 25 MB). Dùng cho hộp soạn bài và ô soạn
 * tin nhắn của web, app.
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
