"use client";

import { blockTitle, FRIEND_MESSAGES, unfriendTitle } from "@xom-nho/api";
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

/**
 * Hộp hỏi lại trước khi Hủy kết bạn hay Chặn (MASTER mục 8, hồ sơ), dùng ở hồ sơ và trang bạn bè.
 * Đang gửi thì không đóng được; lỗi hiện trong hộp. `kind` giữ nguyên khi đóng để chữ không đổi lúc hộp mờ dần.
 */
export function FriendConfirmDialog({
  open,
  onOpenChange,
  kind,
  name,
  pending,
  error,
  onConfirm,
  onCloseAutoFocus,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kind: "unfriend" | "block";
  name: string;
  pending: boolean;
  error: string | null;
  onConfirm: () => void;
  onCloseAutoFocus?: (event: Event) => void;
}) {
  const isBlock = kind === "block";
  return (
    <Dialog open={open} onOpenChange={(next) => !pending && onOpenChange(next)}>
      <DialogContent className="sm:max-w-md" onCloseAutoFocus={onCloseAutoFocus}>
        <DialogHeader>
          <DialogTitle>{isBlock ? blockTitle(name) : unfriendTitle(name)}</DialogTitle>
          <DialogDescription>
            {isBlock ? FRIEND_MESSAGES.BLOCK_DESCRIPTION : FRIEND_MESSAGES.UNFRIEND_DESCRIPTION}
          </DialogDescription>
        </DialogHeader>
        <FormAlert message={error} />
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={() => onOpenChange(false)}
          >
            {isBlock ? FRIEND_MESSAGES.BLOCK_CANCEL : FRIEND_MESSAGES.UNFRIEND_KEEP}
          </Button>
          <Button type="button" variant="destructive" loading={pending} onClick={onConfirm}>
            {isBlock ? FRIEND_MESSAGES.BLOCK : FRIEND_MESSAGES.UNFRIEND}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
