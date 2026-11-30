"use client";

import {
  type ConversationItem,
  formatRelativeTime,
  INBOX_MESSAGES,
  initials,
  MESSAGE_MESSAGES,
} from "@xom-nho/api";
import { Avatar, AvatarFallback, AvatarImage } from "@xom-nho/ui/components/avatar";
import { DropdownMenuItem } from "@xom-nho/ui/components/dropdown-menu";
import { Skeleton } from "@xom-nho/ui/components/skeleton";
import { cn } from "@xom-nho/ui/lib/utils";
import { MessagesSquare } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { HeaderPanel } from "@/components/layout/header-panel";
import { useRealtime } from "@/features/realtime";
import { browserApi } from "@/lib/browser-api";
import { userAvatarSrc } from "@/lib/media-url";

/** Số cuộc trò chuyện hiện trong bảng ở header; xem hết ở `/tin-nhan`. */
const MENU_SIZE = 5;

type MenuState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; items: ConversationItem[]; now: Date };

/** Đoạn xem trước trong bảng: không biết id của mình ở header nên không ghi "Bạn:" (trang tin nhắn có ghi). */
function menuPreview(item: ConversationItem): string {
  const last = item.lastMessage;
  if (!last) return "";
  if (last.deleted) return MESSAGE_MESSAGES.RECALLED;
  return last.preview || (last.hasMedia ? MESSAGE_MESSAGES.MEDIA_ONLY : "");
}

/**
 * Nút Tin nhắn ở header (docs/tinh-nang.md mục 5, MASTER "Nút tròn ở header"): số cuộc trò chuyện có tin chưa đọc
 * (Hộp chính và Tin nhắn chờ) cập nhật ngay qua Socket.IO; mở bảng thì tải 5 cuộc mới nhất của Hộp chính, cuối bảng
 * là liên kết tới `/tin-nhan`.
 */
export function MessagesMenu() {
  const { unread } = useRealtime();
  const [state, setState] = useState<MenuState>({ status: "idle" });
  const request = useRef<AbortController | null>(null);
  const total = unread ? unread.inbox + unread.requests : 0;

  function onOpenChange(open: boolean) {
    if (!open) return;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setState((current) => (current.status === "ready" ? current : { status: "loading" }));
    browserApi.conversations
      .list({ page: 1, pageSize: MENU_SIZE }, controller.signal)
      .then((res) =>
        setState({ status: "ready", items: res.data.slice(0, MENU_SIZE), now: new Date() }),
      )
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === "AbortError") return;
        setState({ status: "error" });
      });
  }

  let items;
  if (state.status === "loading" || state.status === "idle") {
    items = (
      <div aria-hidden="true" className="flex flex-col gap-1 p-1">
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="flex items-center gap-3 px-2 py-2">
            <Skeleton className="size-10 rounded-full" />
            <div className="flex flex-col gap-1.5">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-3.5 w-40" />
            </div>
          </div>
        ))}
      </div>
    );
  } else if (state.status === "error") {
    items = (
      <DropdownMenuItem
        disabled
        className="justify-center py-6 text-center text-sm whitespace-normal text-muted-foreground data-disabled:opacity-100"
      >
        {INBOX_MESSAGES.LOAD_ERROR}
      </DropdownMenuItem>
    );
  } else if (state.items.length > 0) {
    items = state.items.map((item) => {
      const isUnread = item.unreadCount > 0;
      return (
        <DropdownMenuItem key={item.id} asChild className="items-start gap-3 py-2">
          <Link href={`/tin-nhan/${item.id}`}>
            <Avatar className="size-10 text-sm font-semibold">
              <AvatarImage src={userAvatarSrc(item.other) ?? undefined} alt="" />
              <AvatarFallback>{initials(item.other.name)}</AvatarFallback>
            </Avatar>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className={cn("truncate", isUnread ? "font-bold" : "font-semibold")}>
                {item.other.name}
                {isUnread && <span className="sr-only">, có tin chưa đọc</span>}
              </span>
              <span
                className={cn(
                  "truncate text-sm",
                  isUnread ? "font-semibold text-foreground" : "text-muted-foreground",
                )}
              >
                {menuPreview(item)}
              </span>
            </span>
            {item.lastMessage && (
              <span className="shrink-0 pt-0.5 text-xs text-muted-foreground">
                {formatRelativeTime(item.lastMessage.createdAt, state.now)}
              </span>
            )}
          </Link>
        </DropdownMenuItem>
      );
    });
  }

  return (
    <HeaderPanel
      label={INBOX_MESSAGES.TITLE}
      title={INBOX_MESSAGES.TITLE}
      icon={<MessagesSquare aria-hidden="true" />}
      unread={total}
      emptyMessage={INBOX_MESSAGES.EMPTY}
      items={items}
      onOpenChange={onOpenChange}
      footer={
        <DropdownMenuItem asChild className="justify-center font-medium">
          <Link href="/tin-nhan">{INBOX_MESSAGES.SEE_ALL}</Link>
        </DropdownMenuItem>
      }
    />
  );
}
