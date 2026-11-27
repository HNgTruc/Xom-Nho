"use client";

import { FRIEND_MESSAGES, friendRowActionsLabel } from "@xom-nho/api";
import { Button } from "@xom-nho/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@xom-nho/ui/components/dropdown-menu";
import { Ellipsis, LockOpen, UserCheck, UserMinus, UserX } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { FRIEND_ACTIONS, type FriendAction, friendErrorText } from "@/lib/friend-actions";
import { FriendConfirmDialog } from "./friend-confirm-dialog";

/** Dòng thuộc danh sách nào: bạn bè, lời mời nhận được, lời mời đã gửi, người đã chặn. */
export type FriendRowKind = "friend" | "incoming" | "outgoing" | "blocked";

/** Điện thoại: vùng bấm cao 44px (MASTER mục 10). */
const touch = "max-sm:h-11";

/**
 * Nút của một dòng trong danh sách bạn bè và người đã chặn (docs/tinh-nang.md mục 1.5):
 * - `friend`: nút "…" mở menu Hủy kết bạn (hỏi lại trước)
 * - `incoming`: Chấp nhận, Từ chối
 * - `outgoing`: Hủy lời mời
 * - `blocked`: Bỏ chặn
 *
 * Xong thì dòng vẫn ở nguyên chỗ, nút thay bằng câu kết quả ("Hai bạn đã là bạn bè."): danh sách không xô dưới
 * tay người dùng; số trên tab cập nhật khi tải lại trang. Nút biến mất nên focus chuyển vào câu kết quả.
 */
export function FriendRowActions({
  kind,
  userId,
  name,
  onDone,
}: {
  kind: FriendRowKind;
  userId: string;
  name: string;
  /** Gọi sau khi thao tác thành công (danh sách cần đếm lại, như phần Đã chặn) */
  onDone?: (action: FriendAction) => void;
}) {
  const [pending, setPending] = useState<FriendAction | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const doneRef = useRef<HTMLOutputElement>(null);

  useEffect(() => {
    if (done) doneRef.current?.focus();
  }, [done]);

  async function run(action: FriendAction) {
    setPending(action);
    setError(null);
    setConfirmError(null);
    try {
      await FRIEND_ACTIONS[action].send(userId);
      setConfirmOpen(false);
      setDone(FRIEND_ACTIONS[action].done);
      onDone?.(action);
    } catch (caught) {
      if (confirmOpen) setConfirmError(friendErrorText(caught));
      else setError(friendErrorText(caught));
    } finally {
      setPending(null);
    }
  }

  if (done) {
    return (
      <output
        ref={doneRef}
        tabIndex={-1}
        className="block rounded-sm text-sm font-medium text-muted-foreground outline-none sm:text-right"
      >
        {done}
      </output>
    );
  }

  const busy = pending !== null;
  const button = (action: FriendAction) => ({
    type: "button" as const,
    loading: pending === action,
    disabled: busy,
    onClick: () => void run(action),
  });

  return (
    <div className="flex flex-col gap-1 sm:items-end">
      <div className="flex flex-wrap gap-2 sm:justify-end">
        {kind === "incoming" && (
          <>
            <Button
              {...button("accept")}
              className={touch}
              aria-label={`${FRIEND_MESSAGES.ACCEPT}: ${name}`}
            >
              <UserCheck aria-hidden="true" />
              {FRIEND_MESSAGES.ACCEPT_SHORT}
            </Button>
            <Button
              {...button("decline")}
              variant="outline"
              className={touch}
              aria-label={`${FRIEND_MESSAGES.DECLINE}: ${name}`}
            >
              {FRIEND_MESSAGES.DECLINE}
            </Button>
          </>
        )}

        {kind === "outgoing" && (
          <Button
            {...button("cancel")}
            variant="outline"
            className={touch}
            aria-label={`${FRIEND_MESSAGES.CANCEL_REQUEST}: ${name}`}
          >
            <UserX aria-hidden="true" />
            {FRIEND_MESSAGES.CANCEL_REQUEST}
          </Button>
        )}

        {kind === "blocked" && (
          <Button
            {...button("unblock")}
            variant="outline"
            className={touch}
            aria-label={`${FRIEND_MESSAGES.UNBLOCK}: ${name}`}
          >
            <LockOpen aria-hidden="true" />
            {FRIEND_MESSAGES.UNBLOCK}
          </Button>
        )}

        {kind === "friend" && (
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={busy}
                className="max-sm:size-11"
                aria-label={friendRowActionsLabel(name)}
              >
                <Ellipsis aria-hidden="true" className="size-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                variant="destructive"
                onSelect={() => {
                  setConfirmError(null);
                  setConfirmOpen(true);
                }}
              >
                <UserMinus aria-hidden="true" />
                {FRIEND_MESSAGES.UNFRIEND}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      {error && (
        <p role="alert" className="text-sm font-medium text-destructive sm:text-right">
          {error}
        </p>
      )}

      {kind === "friend" && (
        <FriendConfirmDialog
          open={confirmOpen}
          onOpenChange={setConfirmOpen}
          kind="unfriend"
          name={name}
          pending={pending === "unfriend"}
          error={confirmError}
          onConfirm={() => void run("unfriend")}
          // Hủy kết bạn xong thì nút "…" không còn: focus vào câu kết quả thay vì rơi về `body`
          onCloseAutoFocus={(event) => {
            if (!doneRef.current) return;
            event.preventDefault();
            doneRef.current.focus();
          }}
        />
      )}
    </div>
  );
}
