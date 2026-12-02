import {
  COMPOSER_MESSAGES,
  ERROR_MESSAGES,
  FILE_MESSAGES,
  hasChanges,
  LIMITS,
  MEDIA_KINDS,
  type MediaItem,
  type MediaKind,
  type PostDetail,
  postChanges,
  postEditorValues,
  type PostEditorValues,
} from "@xom-nho/api";
import { isApiError, type NativeFile } from "@xom-nho/api/api-client";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { type PickedAsset, toPickedFile } from "../lib/picked-file";

type UploadStatus = "uploading" | "done" | "error";

/** Một ô ảnh/video trong form: file vừa chọn (đang tải, xong, lỗi) hoặc file đã có trong bài đang sửa. */
export interface Attachment {
  key: string;
  kind: MediaKind;
  /** Tên cho trình đọc màn hình và nút gỡ: tên file, hoặc "Ảnh 2" với file đã có trong bài */
  name: string;
  status: UploadStatus;
  media?: MediaItem;
  error?: string;
  /** Chỉ file vừa chọn mới có: `file.uri` là ảnh xem trước trên máy */
  file?: NativeFile;
  controller?: AbortController;
}

export type PostField = "title" | "content" | "category" | "mediaIds";
export type PostFieldErrors = Partial<Record<PostField, string>>;

const POST_FIELDS: readonly string[] = ["title", "content", "category", "mediaIds"];

/** Kết quả `safeParse` của Zod, viết theo cấu trúc để app không phải phụ thuộc thẳng vào `zod`. */
type ParseResult<T> =
  | { success: true; data: T }
  | { success: false; error: { issues: { path: PropertyKey[]; message: string }[] } };

function existingAttachment(media: MediaItem, index: number): Attachment {
  return {
    key: `e-${media.id}`,
    kind: media.kind,
    name: `${media.kind === MEDIA_KINDS.VIDEO ? "Video" : "Ảnh"} ${index + 1}`,
    status: "done",
    media,
  };
}

let nextKey = 0;

/**
 * Trạng thái form soạn bài trên app (docs/tinh-nang.md mục 2.3), cùng cách làm với hộp soạn của web
 * (`frontend/web/src/features/posts/hooks/use-post-editor.ts`), dùng cho tab Viết và màn Sửa bài:
 * ô chữ, danh mục, ảnh/video tải lên ngay khi chọn, lỗi từng ô, "đang dở" để hỏi lại khi bỏ.
 * - Đăng bài: bắt đầu từ `defaults`; danh mục mặc định là danh mục đầu khi danh sách tải xong (`ensureCategory`).
 * - Sửa bài: gọi `load(post)`; "đang dở" là đã khác bài lúc mở.
 */
export function usePostEditor(defaults: PostEditorValues) {
  const [baseline, setBaseline] = useState(defaults);
  const [title, setTitle] = useState(defaults.title);
  const [content, setContent] = useState(defaults.content);
  const [category, setCategory] = useState(defaults.category);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [errors, setErrors] = useState<PostFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  // Rời màn khi đang tải: dừng tải
  const attachmentsRef = useRef(attachments);
  useEffect(() => {
    attachmentsRef.current = attachments;
  }, [attachments]);
  useEffect(
    () => () => {
      for (const item of attachmentsRef.current) item.controller?.abort();
    },
    [],
  );

  const values: PostEditorValues = {
    title,
    content,
    category,
    mediaIds: attachments.flatMap((item) => (item.media ? [item.media.id] : [])),
  };
  const changes = postChanges(baseline, values);
  const uploading = attachments.some((item) => item.status === "uploading");
  const dirty = hasChanges(changes) || attachments.some((item) => item.status !== "done");
  const room = LIMITS.POST_MEDIA_MAX - attachments.length;

  function fill(next: PostEditorValues, nextAttachments: Attachment[]) {
    for (const item of attachments) item.controller?.abort();
    setBaseline(next);
    setTitle(next.title);
    setContent(next.content);
    setCategory(next.category);
    setAttachments(nextAttachments);
    setErrors({});
    setFormError(null);
  }

  /** Đổ bài cần sửa vào form: ảnh, video đã có hiện như ô đã tải xong. */
  function load(post: PostDetail) {
    fill(postEditorValues(post), post.media.map(existingAttachment));
  }

  /** Xóa trắng về `defaults` (đăng xong, bỏ bài). Giữ danh mục đang chọn làm mặc định cho bài sau. */
  function reset() {
    fill({ ...defaults, category: category || defaults.category }, []);
  }

  /** Danh mục mặc định là danh mục đầu, khi danh sách danh mục tải xong mà chưa chọn gì. */
  function ensureCategory(slug: string | undefined) {
    if (!slug || category) return;
    setCategory(slug);
    setBaseline((current) => ({ ...current, category: slug }));
  }

  function updateAttachment(key: string, patch: Partial<Attachment>) {
    setAttachments((items) =>
      items.map((item) => (item.key === key ? { ...item, ...patch } : item)),
    );
  }

  async function upload(item: Attachment & { file: NativeFile; controller: AbortController }) {
    try {
      const { data } = await api.files.upload(item.file, item.file.name, item.controller.signal);
      updateAttachment(item.key, { status: "done", media: data });
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      updateAttachment(item.key, {
        status: "error",
        error: isApiError(error) ? error.message : FILE_MESSAGES.UPLOAD_FAILED,
      });
    }
  }

  /** Thêm file vừa chọn hay vừa chụp: file hợp lệ tải lên ngay, file sai loại, quá cỡ hiện lỗi trong ô. */
  function addAssets(assets: PickedAsset[]) {
    if (assets.length === 0) return;
    setErrors((current) => ({
      ...current,
      mediaIds: assets.length > room ? COMPOSER_MESSAGES.TOO_MANY : undefined,
    }));

    const added = assets.slice(0, Math.max(room, 0)).map((asset) => {
      const picked = toPickedFile(asset);
      return {
        key: `m${nextKey++}`,
        kind: picked.kind,
        name: picked.file.name,
        status: picked.error ? ("error" as const) : ("uploading" as const),
        error: picked.error,
        file: picked.file,
        controller: new AbortController(),
      };
    });
    setAttachments((items) => [...items, ...added]);
    for (const item of added) if (item.status === "uploading") void upload(item);
  }

  /** Báo "tối đa 10 file" khi đã đủ mà còn bấm thêm. */
  function reportFull() {
    setErrors((current) => ({ ...current, mediaIds: COMPOSER_MESSAGES.TOO_MANY }));
  }

  function removeAttachment(key: string) {
    const item = attachments.find((candidate) => candidate.key === key);
    if (!item) return;
    item.controller?.abort();
    setAttachments((items) => items.filter((candidate) => candidate.key !== key));
    setErrors((current) => ({ ...current, mediaIds: undefined }));
  }

  /**
   * Gửi bài: chờ file tải xong, kiểm tra bằng `parse` (schema Zod của `api`), rồi `send`.
   * Lỗi theo ô hiện dưới ô; lỗi chung (như "Bạn chưa thay đổi gì") hiện trên nút gửi. Trả kết quả của `send`
   * nếu gửi xong, `null` nếu chưa.
   */
  async function submit<T, R>(
    parse: (values: PostEditorValues) => ParseResult<T>,
    send: (data: T) => Promise<R>,
  ): Promise<R | null> {
    setFormError(null);
    if (uploading) {
      setFormError(COMPOSER_MESSAGES.WAIT_UPLOAD);
      return null;
    }
    if (attachments.some((item) => item.status === "error")) {
      setErrors((current) => ({ ...current, mediaIds: FILE_MESSAGES.NOT_ATTACHABLE }));
      return null;
    }

    const parsed = parse(values);
    if (!parsed.success) {
      const next: PostFieldErrors = {};
      let general: string | null = null;
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (typeof field === "string" && POST_FIELDS.includes(field)) {
          next[field as PostField] ??= issue.message;
        } else {
          general ??= issue.message;
        }
      }
      setErrors(next);
      setFormError(general);
      return null;
    }

    setErrors({});
    setPending(true);
    try {
      return await send(parsed.data);
    } catch (error) {
      if (isApiError(error)) {
        setFormError(error.message);
        if (error.fields) setErrors(error.fields as PostFieldErrors);
      } else {
        setFormError(ERROR_MESSAGES.INTERNAL_ERROR);
      }
      return null;
    } finally {
      setPending(false);
    }
  }

  return {
    title,
    setTitle,
    content,
    setContent,
    category,
    setCategory,
    attachments,
    errors,
    formError,
    pending,
    uploading,
    dirty,
    room,
    changes,
    load,
    reset,
    ensureCategory,
    addAssets,
    reportFull,
    removeAttachment,
    submit,
  };
}

export type PostEditor = ReturnType<typeof usePostEditor>;
