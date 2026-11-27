"use client";

import { ERROR_MESSAGES, FILE_MESSAGES, IMAGE_MIME_TYPES, LIMITS } from "@xom-nho/api";
import { isApiError } from "@xom-nho/api/api-client";
import { Button } from "@xom-nho/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@xom-nho/ui/components/dialog";
import { FormAlert } from "@xom-nho/ui/components/form-alert";
import { cn } from "@xom-nho/ui/lib/utils";
import { ImagePlus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { type ChangeEvent, type ReactNode, useRef, useState } from "react";

const ACCEPT = IMAGE_MIME_TYPES.join(",");

function errorText(error: unknown): string {
  return isApiError(error) ? error.message : ERROR_MESSAGES.INTERNAL_ERROR;
}

export type ProfileImageMessages = {
  /** Chọn file không phải ảnh JPG, PNG, WebP */
  notImage: string;
  saved: string;
  removed: string;
  hint: string;
  removeTitle: string;
  removeDescription: string;
};

/**
 * Đổi, xóa một ảnh hồ sơ ở `/cai-dat` (ảnh đại diện, ảnh bìa; docs/tinh-nang.md mục 1.4). Chọn ảnh là tải lên ngay,
 * backend xóa ảnh cũ. Kiểm tra loại và cỡ ở trình duyệt trước (backend kiểm tra lại bằng chữ ký nhị phân). Xóa
 * ảnh hỏi lại vì file bị xóa hẳn. Xong thì làm mới trang để header, hồ sơ cập nhật.
 * - `upload` trả đường dẫn ảnh mới để xem trước; `preview` vẽ khung xem trước (tròn, hay dải ngang).
 * - `layout`: `row` ảnh bên trái nút (ảnh đại diện), `stack` ảnh trên nút (ảnh bìa).
 */
export function ProfileImageSetting({
  initialSrc,
  upload,
  remove,
  messages,
  preview,
  layout,
}: {
  initialSrc: string | null;
  upload: (file: File) => Promise<string | null>;
  remove: () => Promise<unknown>;
  messages: ProfileImageMessages;
  preview: (src: string | null) => ReactNode;
  layout: "row" | "stack";
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [src, setSrc] = useState(initialSrc);
  const [pending, setPending] = useState<"upload" | "remove" | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [message, setMessage] = useState<{ tone: "error" | "success"; text: string } | null>(null);

  function check(file: File): string | null {
    if (!(IMAGE_MIME_TYPES as readonly string[]).includes(file.type)) return messages.notImage;
    if (file.size > LIMITS.IMAGE_MAX_BYTES) return FILE_MESSAGES.IMAGE_TOO_LARGE;
    return null;
  }

  async function onFileChosen(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Cho chọn lại đúng file đó lần nữa (sau khi báo lỗi chẳng hạn)
    event.target.value = "";
    if (!file) return;

    const problem = check(file);
    if (problem) {
      setMessage({ tone: "error", text: problem });
      return;
    }

    setPending("upload");
    setMessage(null);
    try {
      setSrc(await upload(file));
      setMessage({ tone: "success", text: messages.saved });
      router.refresh();
    } catch (error) {
      setMessage({ tone: "error", text: errorText(error) });
    } finally {
      setPending(null);
    }
  }

  async function onRemove() {
    setPending("remove");
    setMessage(null);
    try {
      await remove();
      setSrc(null);
      setConfirmOpen(false);
      setMessage({ tone: "success", text: messages.removed });
      router.refresh();
    } catch (error) {
      setConfirmOpen(false);
      setMessage({ tone: "error", text: errorText(error) });
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {message?.tone === "error" && <FormAlert message={message.text} />}
      {message?.tone === "success" && (
        <output className="block rounded-md bg-accent px-4 py-3 text-base text-accent-foreground">
          {message.text}
        </output>
      )}

      <div
        className={cn(
          "flex flex-col items-start gap-4",
          layout === "row" && "sm:flex-row sm:items-center sm:gap-6",
        )}
      >
        {preview(src)}

        <div className="flex flex-col gap-3">
          <input ref={inputRef} type="file" accept={ACCEPT} hidden onChange={onFileChosen} />
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              loading={pending === "upload"}
              disabled={pending !== null}
              onClick={() => inputRef.current?.click()}
            >
              <ImagePlus aria-hidden="true" />
              {src ? "Đổi ảnh" : "Tải ảnh lên"}
            </Button>
            {src && (
              <Button
                type="button"
                variant="ghost"
                disabled={pending !== null}
                onClick={() => setConfirmOpen(true)}
              >
                <Trash2 aria-hidden="true" />
                Xóa ảnh
              </Button>
            )}
          </div>
          <p className="text-sm text-muted-foreground">{messages.hint}</p>
        </div>
      </div>

      <Dialog
        open={confirmOpen}
        onOpenChange={(open) => pending !== "remove" && setConfirmOpen(open)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{messages.removeTitle}</DialogTitle>
            <DialogDescription>{messages.removeDescription}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={pending === "remove"}
              onClick={() => setConfirmOpen(false)}
            >
              Giữ lại
            </Button>
            <Button
              type="button"
              variant="destructive"
              loading={pending === "remove"}
              onClick={onRemove}
            >
              Xóa ảnh
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
