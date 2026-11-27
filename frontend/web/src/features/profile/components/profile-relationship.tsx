"use client";

import { blockTitle, FRIEND_MESSAGES, type FriendshipState, unfriendTitle } from "@xom-nho/api";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@xom-nho/ui/components/dropdown-menu";
import { FormAlert } from "@xom-nho/ui/components/form-alert";
import { cn } from "@xom-nho/ui/lib/utils";
import {
  Ban,
  ChevronDown,
  Ellipsis,
  LockOpen,
  Settings,
  UserCheck,
  UserMinus,
  UserPlus,
  UserX,
} from "lucide-react";
import Link from "next/link";
import { createContext, type ReactNode, use, useEffect, useRef, useState } from "react";
import { browserApi } from "@/lib/browser-api";
import { numberFormat } from "@/lib/format";
import { canBlock, relationshipView } from "../lib/relationship-actions";

type RelationshipContextValue = {
  state: FriendshipState;
  setState: (state: FriendshipState) => void;
};

const RelationshipContext = createContext<RelationshipContextValue | null>(null);

function useRelationship(): RelationshipContextValue {
  const value = use(RelationshipContext);
  if (!value) throw new Error("Cần bọc trong <ProfileRelationshipProvider>");
  return value;
}

function sameState(a: FriendshipState, b: FriendshipState): boolean {
  return (
    a.friendCount === b.friendCount &&
    a.relationship.status === b.relationship.status &&
    a.relationship.blockedByMe === b.relationship.blockedByMe &&
    a.relationship.canRequest === b.relationship.canRequest
  );
}

/**
 * Giữ quan hệ với người đang xem và số bạn của chủ hồ sơ. Nút (`FriendActions`) và số (`FriendCount`) nằm ở hai
 * chỗ trong đầu trang hồ sơ nên dùng chung một state: bấm Kết bạn, Hủy kết bạn thì số đổi ngay, không tải lại
 * trang (`FriendshipState` là trạng thái sau thao tác). Trang tải lại dữ liệu (`router.refresh()`) thì lấy số mới.
 */
export function ProfileRelationshipProvider({
  initial,
  children,
}: {
  initial: FriendshipState;
  children: ReactNode;
}) {
  const [state, setState] = useState(initial);
  const [server, setServer] = useState(initial);
  if (!sameState(server, initial)) {
    setServer(initial);
    setState(initial);
  }
  return <RelationshipContext value={{ state, setState }}>{children}</RelationshipContext>;
}

/** Số bạn bè của chủ hồ sơ (chỉ con số), đổi theo nút kết bạn. */
export function FriendCount() {
  return numberFormat.format(useRelationship().state.friendCount);
}

type Action = "add" | "accept" | "cancel" | "decline" | "unfriend" | "block" | "unblock";

const ACTIONS: Record<
  Action,
  { send: (userId: string) => Promise<{ data: FriendshipState }>; done: string }
> = {
  add: { send: (id) => browserApi.friends.add(id), done: FRIEND_MESSAGES.REQUEST_SENT },
  accept: { send: (id) => browserApi.friends.add(id), done: FRIEND_MESSAGES.ACCEPTED },
  cancel: { send: (id) => browserApi.friends.remove(id), done: FRIEND_MESSAGES.REQUEST_CANCELLED },
  decline: { send: (id) => browserApi.friends.remove(id), done: FRIEND_MESSAGES.DECLINED },
  unfriend: { send: (id) => browserApi.friends.remove(id), done: FRIEND_MESSAGES.UNFRIENDED },
  block: { send: (id) => browserApi.blocks.block(id), done: FRIEND_MESSAGES.BLOCKED },
  unblock: { send: (id) => browserApi.blocks.unblock(id), done: FRIEND_MESSAGES.UNBLOCKED },
};

type Notice = { tone: "info" | "error"; text: string };

/** Điện thoại: vùng bấm cao 44px (MASTER mục 10). */
const touch = "max-sm:h-11";

/** Nút đầu hàng (nút chính sau thao tác). */
function focusFirst(row: HTMLElement | null) {
  row?.querySelector<HTMLElement>("button, a")?.focus();
}

const errorText = (error: unknown) => (isApiError(error) ? error.message : FRIEND_MESSAGES.FAILED);

/**
 * Nút quan hệ ở đầu trang hồ sơ (docs/tinh-nang.md mục 1.3, 1.5): Sửa hồ sơ (của mình), Kết bạn, Hủy lời mời,
 * Chấp nhận / Từ chối, Bạn bè (menu Hủy kết bạn), Bỏ chặn; menu "…" có Chặn. Hủy kết bạn và Chặn hỏi lại trước.
 * - Đang gửi thì khóa mọi nút, nút vừa bấm hiện vòng quay. Xong thì nút tự đổi; câu báo thành công chỉ cho trình
 *   đọc màn hình (hiện chữ thì hàng nút cao lên, đẩy cả đầu trang). Lỗi thì hiện chữ tới lần bấm sau.
 * - Nút vừa bấm biến mất (Kết bạn thành Hủy lời mời...) nên đưa focus về nút đầu hàng, không để rơi về `body`.
 * - Bị từ chối (người kia chặn mình, bị cấm) thì hiện câu chung của backend, không nói lý do.
 */
export function FriendActions({ userId, name }: { userId: string; name: string }) {
  const { state, setState } = useRelationship();
  const view = relationshipView(state.relationship);
  const rowRef = useRef<HTMLDivElement>(null);
  const refocus = useRef(false);
  const [pending, setPending] = useState<Action | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  // Loại hộp giữ nguyên khi đóng: không thì chữ trong hộp đổi giữa lúc hộp đang mờ dần
  const [confirmKind, setConfirmKind] = useState<"unfriend" | "block">("unfriend");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  // Câu báo thành công (chỉ trình đọc màn hình nghe) tự xóa sau 5 giây
  useEffect(() => {
    if (notice?.tone !== "info") return;
    const timer = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    if (!refocus.current) return;
    refocus.current = false;
    focusFirst(rowRef.current);
  }, [state.relationship]);

  async function run(action: Action) {
    setPending(action);
    setNotice(null);
    setConfirmError(null);
    try {
      const { data } = await ACTIONS[action].send(userId);
      refocus.current = true;
      setState(data);
      setConfirmOpen(false);
      setNotice({ tone: "info", text: ACTIONS[action].done });
    } catch (error) {
      if (confirmOpen) setConfirmError(errorText(error));
      else setNotice({ tone: "error", text: errorText(error) });
    } finally {
      setPending(null);
    }
  }

  function openConfirm(kind: "unfriend" | "block") {
    setConfirmError(null);
    setConfirmKind(kind);
    setConfirmOpen(true);
  }

  // Hộp mở từ mục menu: đóng hộp thì focus về nút đầu hàng (mục menu, có khi cả nút mở menu, đã biến mất)
  function onDialogCloseFocus(event: Event) {
    event.preventDefault();
    focusFirst(rowRef.current);
  }

  const busy = pending !== null;
  const isBlock = confirmKind === "block";
  const button = (action: Action) => ({
    type: "button" as const,
    loading: pending === action,
    disabled: busy,
    onClick: () => void run(action),
  });

  if (view.kind === "self") {
    return (
      <Button asChild variant="outline" className={touch}>
        <Link href="/cai-dat">
          <Settings aria-hidden="true" />
          Sửa hồ sơ
        </Link>
      </Button>
    );
  }

  return (
    <div className="flex flex-col items-start gap-1 sm:items-end">
      <div ref={rowRef} className="flex flex-wrap gap-2 sm:justify-end">
        {view.kind === "add" && (
          <Button {...button("add")} className={touch}>
            <UserPlus aria-hidden="true" />
            {FRIEND_MESSAGES.ADD}
          </Button>
        )}

        {view.kind === "outgoing" && (
          <Button {...button("cancel")} variant="outline" className={touch}>
            <UserX aria-hidden="true" />
            {FRIEND_MESSAGES.CANCEL_REQUEST}
          </Button>
        )}

        {view.kind === "incoming" && (
          <>
            {view.canAccept && (
              <Button {...button("accept")} className={touch} aria-label={FRIEND_MESSAGES.ACCEPT}>
                <UserCheck aria-hidden="true" />
                {/* Điện thoại: "Chấp nhận kết bạn", "Từ chối" và nút "…" không vừa một dòng */}
                <span className="sm:hidden">{FRIEND_MESSAGES.ACCEPT_SHORT}</span>
                <span className="max-sm:hidden">{FRIEND_MESSAGES.ACCEPT}</span>
              </Button>
            )}
            <Button {...button("decline")} variant="outline" className={touch}>
              {FRIEND_MESSAGES.DECLINE}
            </Button>
          </>
        )}

        {view.kind === "friends" && (
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="outline" disabled={busy} className={touch}>
                <UserCheck aria-hidden="true" />
                {FRIEND_MESSAGES.FRIENDS}
                <ChevronDown aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem variant="destructive" onSelect={() => openConfirm("unfriend")}>
                <UserMinus aria-hidden="true" />
                {FRIEND_MESSAGES.UNFRIEND}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}

        {view.kind === "blocked" && (
          <Button {...button("unblock")} variant="outline" className={touch}>
            <LockOpen aria-hidden="true" />
            {FRIEND_MESSAGES.UNBLOCK}
          </Button>
        )}

        {canBlock(view) && (
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="icon"
                disabled={busy}
                className="max-sm:size-11"
                aria-label={FRIEND_MESSAGES.MORE_ACTIONS}
              >
                <Ellipsis aria-hidden="true" className="size-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem variant="destructive" onSelect={() => openConfirm("block")}>
                <Ban aria-hidden="true" />
                {FRIEND_MESSAGES.BLOCK}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      <output
        aria-live="polite"
        className={cn(
          "text-sm font-medium text-destructive empty:hidden sm:text-right",
          notice?.tone === "info" && "sr-only",
        )}
      >
        {notice?.text}
      </output>

      <Dialog open={confirmOpen} onOpenChange={(open) => !busy && setConfirmOpen(open)}>
        <DialogContent className="sm:max-w-md" onCloseAutoFocus={onDialogCloseFocus}>
          <DialogHeader>
            <DialogTitle>{isBlock ? blockTitle(name) : unfriendTitle(name)}</DialogTitle>
            <DialogDescription>
              {isBlock ? FRIEND_MESSAGES.BLOCK_DESCRIPTION : FRIEND_MESSAGES.UNFRIEND_DESCRIPTION}
            </DialogDescription>
          </DialogHeader>
          <FormAlert message={confirmError} />
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => setConfirmOpen(false)}
            >
              {isBlock ? FRIEND_MESSAGES.BLOCK_CANCEL : FRIEND_MESSAGES.UNFRIEND_KEEP}
            </Button>
            <Button
              type="button"
              variant="destructive"
              loading={pending === confirmKind}
              disabled={busy}
              onClick={() => void run(confirmKind)}
            >
              {isBlock ? FRIEND_MESSAGES.BLOCK : FRIEND_MESSAGES.UNFRIEND}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
