"use client";

import {
  CHAT_MESSAGES,
  FILE_MESSAGES,
  LIMITS,
  MEDIA_KINDS,
  type MediaItem,
  type MediaKind,
  MESSAGE_MESSAGES,
  REALTIME_TIMING,
  type SendMessageInput,
  sendMessageSchema,
} from "@xom-nho/api";
import { isApiError } from "@xom-nho/api/api-client";
import { Button } from "@xom-nho/ui/components/button";
import { Textarea } from "@xom-nho/ui/components/textarea";
import { cn } from "@xom-nho/ui/lib/utils";
import { CircleAlert, ImagePlus, LoaderCircle, SendHorizontal, Video, X } from "lucide-react";
import { type ChangeEvent, type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { browserApi } from "@/lib/browser-api";
import { checkMediaFile } from "@/lib/media-file";

interface Attachment {
  key: string;
  kind: MediaKind;
  name: string;
  previewUrl: string;
  status: "uploading" | "done" | "error";
  media?: MediaItem;
  error?: string;
  controller: AbortController;
}

let nextKey = 0;

function release(item: Attachment) {
  item.controller.abort();
  URL.revokeObjectURL(item.previewUrl);
}

/**
 * Ô soạn tin (docs/tinh-nang.md mục 5): chữ thường đến 5000 ký tự, tối đa 4 ảnh/video tải lên ngay khi chọn (kiểm
 * tra loại và cỡ ở trình duyệt trước, backend kiểm tra lại). Enter gửi, Shift+Enter xuống dòng; đang gõ chữ có dấu
 * (bộ gõ Telex/VNI đang ghép chữ) thì Enter không gửi. Gõ chữ thì báo "đang gõ" cách nhau ít nhất 2 giây.
 * Gửi lỗi thì giữ nguyên chữ và file, hiện câu báo.
 */
export function MessageComposer({
  onSend,
  onTyping,
}: {
  onSend: (input: SendMessageInput) => Promise<void>;
  onTyping: () => void;
}) {
  const inputId = useId();
  const hintId = useId();
  const errorId = useId();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [content, setContent] = useState("");
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const lastTyping = useRef(0);

  // Rời trang khi đang tải: dừng tải, gỡ URL xem trước
  const attachmentsRef = useRef(attachments);
  useEffect(() => {
    attachmentsRef.current = attachments;
  }, [attachments]);
  useEffect(
    () => () => {
      for (const item of attachmentsRef.current) release(item);
    },
    [],
  );

  // Ô chữ cao theo nội dung, tối đa khoảng 6 dòng rồi cuộn bên trong
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 160)}px`;
    // Chỉ cuộn bên trong khi đã chạm chiều cao tối đa (một dòng thì không hiện thanh cuộn)
    textarea.style.overflowY = textarea.scrollHeight > 160 ? "auto" : "hidden";
  }, [content]);

  const uploading = attachments.some((item) => item.status === "uploading");
  const ready = attachments.filter((item) => item.status === "done" && item.media);
  const canSubmit = !pending && !uploading && (content.trim().length > 0 || ready.length > 0);

  function update(key: string, patch: Partial<Attachment>) {
    setAttachments((items) =>
      items.map((item) => (item.key === key ? { ...item, ...patch } : item)),
    );
  }

  async function upload(item: Attachment, file: File) {
    try {
      const { data } = await browserApi.files.uploadForMessage(
        file,
        file.name,
        item.controller.signal,
      );
      update(item.key, { status: "done", media: data });
    } catch (uploadError) {
      if (uploadError instanceof Error && uploadError.name === "AbortError") return;
      update(item.key, {
        status: "error",
        error: isApiError(uploadError) ? uploadError.message : FILE_MESSAGES.UPLOAD_FAILED,
      });
    }
  }

  function onFilesChosen(event: ChangeEvent<HTMLInputElement>) {
    const files = [...(event.target.files ?? [])];
    event.target.value = "";
    if (files.length === 0) return;
    const room = LIMITS.MESSAGE_MEDIA_MAX - attachments.length;
    setError(files.length > room ? MESSAGE_MESSAGES.TOO_MANY_FILES : null);

    const added = files.slice(0, Math.max(room, 0)).map((file) => {
      const check = checkMediaFile(file);
      const item: Attachment = {
        key: `a${nextKey++}`,
        kind: "kind" in check ? check.kind : MEDIA_KINDS.IMAGE,
        name: file.name,
        previewUrl: URL.createObjectURL(file),
        status: "error" in check ? "error" : "uploading",
        error: "error" in check ? check.error : undefined,
        controller: new AbortController(),
      };
      return { item, file };
    });
    setAttachments((items) => [...items, ...added.map(({ item }) => item)]);
    for (const { item, file } of added) if (item.status === "uploading") void upload(item, file);
  }

  function remove(key: string) {
    const item = attachments.find((candidate) => candidate.key === key);
    if (item) release(item);
    setAttachments((items) => items.filter((candidate) => candidate.key !== key));
    setError(null);
  }

  async function submit() {
    if (!canSubmit) return;
    const parsed = sendMessageSchema.safeParse({
      content,
      mediaIds: ready.map((item) => item.media!.id),
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? MESSAGE_MESSAGES.EMPTY);
      return;
    }
    setPending(true);
    setError(null);
    try {
      await onSend(parsed.data);
      setContent("");
      // File đã gắn vào tin: chỉ gỡ URL xem trước, không hủy gì nữa
      for (const item of attachments) URL.revokeObjectURL(item.previewUrl);
      setAttachments([]);
      textareaRef.current?.focus();
    } catch (sendError) {
      setError(isApiError(sendError) ? sendError.message : CHAT_MESSAGES.SEND_FAILED);
    } finally {
      setPending(false);
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    void submit();
  }

  function onChange(value: string) {
    setContent(value);
    const now = Date.now();
    if (value.trim() && now - lastTyping.current >= REALTIME_TIMING.TYPING_THROTTLE_MS) {
      lastTyping.current = now;
      onTyping();
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
      className="flex flex-col gap-2 border-t border-border px-3 pt-3 pb-3 sm:px-4"
    >
      {error && (
        <p
          id={errorId}
          role="alert"
          className="flex items-center gap-1.5 text-sm font-medium text-destructive"
        >
          <CircleAlert aria-hidden="true" className="size-4 shrink-0" />
          {error}
        </p>
      )}

      {attachments.length > 0 && (
        <ul aria-label="Ảnh, video sẽ gửi" className="flex flex-wrap gap-2">
          {attachments.map((item) => (
            <li
              key={item.key}
              className={cn(
                "relative size-16 overflow-hidden rounded-md bg-muted",
                item.status === "error" && "ring-2 ring-destructive",
              )}
            >
              {item.kind === MEDIA_KINDS.VIDEO ? (
                <span className="flex size-full items-center justify-center text-muted-foreground">
                  <Video aria-hidden="true" className="size-6" />
                </span>
              ) : (
                // Ảnh xem trước là `blob:` trong trình duyệt, next/image không tối ưu được
                // oxlint-disable-next-line next/no-img-element
                <img src={item.previewUrl} alt="" className="size-full object-cover" />
              )}
              {item.status === "uploading" && (
                <span className="absolute inset-0 flex items-center justify-center bg-black/45 text-white">
                  <LoaderCircle aria-hidden="true" className="size-5 animate-spin" />
                  <span className="sr-only">Đang tải {item.name}</span>
                </span>
              )}
              {item.status === "error" && <span className="sr-only">{item.error}</span>}
              <button
                type="button"
                onClick={() => remove(item.key)}
                aria-label={`${CHAT_MESSAGES.REMOVE_FILE} ${item.name}`}
                className="absolute top-0.5 right-0.5 inline-flex size-6 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {attachments.find((item) => item.status === "error") && (
        <p className="text-sm text-destructive">
          {attachments.find((item) => item.status === "error")?.error}
        </p>
      )}

      <div className="flex items-end gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
          multiple
          hidden
          onChange={onFilesChosen}
        />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="shrink-0 max-sm:size-11"
          aria-label={CHAT_MESSAGES.ATTACH}
          aria-describedby={hintId}
          title={CHAT_MESSAGES.ATTACH_HINT}
          disabled={attachments.length >= LIMITS.MESSAGE_MEDIA_MAX}
          onClick={() => fileInputRef.current?.click()}
        >
          <ImagePlus aria-hidden="true" />
        </Button>
        <span id={hintId} className="sr-only">
          {CHAT_MESSAGES.ATTACH_HINT}
        </span>
        <label htmlFor={inputId} className="sr-only">
          {CHAT_MESSAGES.COMPOSER_LABEL}
        </label>
        <Textarea
          id={inputId}
          ref={textareaRef}
          rows={1}
          value={content}
          maxLength={LIMITS.MESSAGE_MAX}
          placeholder={CHAT_MESSAGES.COMPOSER_PLACEHOLDER}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={onKeyDown}
          className="max-h-40 min-h-11 flex-1 resize-none rounded-[1.375rem] px-4 py-2.5"
        />
        <Button
          type="submit"
          size="icon"
          className="shrink-0 max-sm:size-11"
          aria-label={CHAT_MESSAGES.SEND}
          loading={pending}
          disabled={!canSubmit}
        >
          <SendHorizontal aria-hidden="true" />
        </Button>
      </div>
    </form>
  );
}
