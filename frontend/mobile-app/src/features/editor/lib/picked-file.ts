import { checkMediaFile, MEDIA_KINDS, type MediaKind } from "@xom-nho/api";
import type { NativeFile } from "@xom-nho/api/api-client";

/** Phần cần dùng của `ImagePickerAsset` (expo-image-picker), viết lại để test không phải nạp module native. */
export interface PickedAsset {
  uri: string;
  fileName?: string | null;
  mimeType?: string | null;
  fileSize?: number | null;
  type?: string | null;
}

/** File chọn từ máy, sẵn sàng tải lên: loại để vẽ ô xem trước, hay lỗi để ô báo ngay không cần gửi. */
export interface PickedFile {
  file: NativeFile;
  kind: MediaKind;
  error?: string;
}

const MIME_BY_EXTENSION: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  heic: "image/heic",
  heif: "image/heif",
  gif: "image/gif",
  mp4: "video/mp4",
  m4v: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
};

function extensionOf(path: string): string {
  const clean = path.split(/[?#]/)[0] ?? "";
  const dot = clean.lastIndexOf(".");
  return dot === -1 ? "" : clean.slice(dot + 1).toLowerCase();
}

function baseName(uri: string): string {
  const clean = uri.split(/[?#]/)[0] ?? "";
  return decodeURIComponent(clean.slice(clean.lastIndexOf("/") + 1));
}

/**
 * Đổi một file vừa chọn hay vừa chụp thành `{ uri, name, type }` cho `api.files.upload`, rồi kiểm tra trước bằng
 * `checkMediaFile` (loại, cỡ) như web; backend vẫn kiểm tra lại bằng chữ ký nhị phân.
 * - MIME: lấy của hệ điều hành, không có thì đoán theo đuôi file (Android đôi khi không trả).
 * - Tên: tên gốc, không có thì lấy từ cuối `uri`.
 * - Cỡ: không biết (`fileSize` trống) thì để backend kiểm tra.
 */
export function toPickedFile(asset: PickedAsset): PickedFile {
  const name = asset.fileName?.trim() || baseName(asset.uri) || "file";
  const type =
    asset.mimeType?.toLowerCase() ||
    MIME_BY_EXTENSION[extensionOf(name)] ||
    MIME_BY_EXTENSION[extensionOf(asset.uri)] ||
    "";
  const looksLikeVideo = asset.type === "video" || type.startsWith("video/");
  const check = checkMediaFile({ type, size: asset.fileSize ?? 0 });
  return {
    file: { uri: asset.uri, name, type: type || "application/octet-stream" },
    kind: "kind" in check ? check.kind : looksLikeVideo ? MEDIA_KINDS.VIDEO : MEDIA_KINDS.IMAGE,
    error: "error" in check ? check.error : undefined,
  };
}
