"use client";

import {
  CHAT_MESSAGES,
  CONVERSATION_FOLDERS,
  type ConversationFolder,
  type ConversationItem,
  formatRelativeTime,
  initials,
  REALTIME_EVENTS,
} from "@xom-nho/api";
import { Avatar, AvatarFallback, AvatarImage } from "@xom-nho/ui/components/avatar";
import { Button } from "@xom-nho/ui/components/button";
import { Skeleton } from "@xom-nho/ui/components/skeleton";
import { cn } from "@xom-nho/ui/lib/utils";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRealtime, useRealtimeEvent } from "@/features/realtime";
import { browserApi } from "@/lib/browser-api";
import { numberFormat } from "@/lib/format";
import { userAvatarSrc } from "@/lib/media-url";
import { previewText } from "../lib/chat-messages";
import { useChatUserId } from "./messages-shell";

type ListState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; items: ConversationItem[]; page: number; totalPages: number };

/** Gộp trang đầu vừa tải lại vào danh sách đang có: trang đầu lên trước, phần còn lại giữ nguyên thứ tự. */
function mergeFirstPage(current: ConversationItem[], first: ConversationItem[]) {
  const ids = new Set(first.map((item) => item.id));
  return [...first, ...current.filter((item) => !ids.has(item.id))];
}

/**
 * Danh sách cuộc trò chuyện (docs/tinh-nang.md mục 5): hai tab Hộp chính / Tin nhắn chờ, mỗi dòng có ảnh, tên, tin
 * cuối, giờ, số tin chưa đọc. Có tin mới (`message:new`), đọc xong (số chưa đọc đổi) hay nối lại sau khi rớt mạng
 * thì tải lại trang đầu.
 */
export function ConversationList({ activeId }: { activeId: string | null }) {
  const meId = useChatUserId();
  const { unread, reconnects } = useRealtime();
  const [folder, setFolder] = useState<ConversationFolder>(CONVERSATION_FOLDERS.INBOX);
  const [state, setState] = useState<ListState>({ status: "loading" });
  const [loadingMore, setLoadingMore] = useState(false);
  const [now, setNow] = useState(() => new Date());

  const load = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const res = await browserApi.conversations.list({ folder, page: 1 }, signal);
        setNow(new Date());
        setState((current) =>
          current.status === "ready"
            ? { ...current, items: mergeFirstPage(current.items, res.data) }
            : { status: "ready", items: res.data, page: 1, totalPages: res.meta.totalPages },
        );
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
        setState((current) => (current.status === "ready" ? current : { status: "error" }));
      }
    },
    [folder],
  );

  // Đổi tab (`load` đổi theo `folder`): tải từ đầu; trạng thái "đang tải" đặt lúc bấm tab
  useEffect(() => {
    const controller = new AbortController();
    // `load` chỉ đặt state sau `await` (khi có kết quả), không đặt đồng bộ trong effect
    // oxlint-disable-next-line react/set-state-in-effect
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  // Số chưa đọc đổi (có tin mới, vừa đọc xong) hay vừa nối lại: tải lại trang đầu, gom các lần đổi dồn dập
  const refreshTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const scheduleRefresh = useCallback(() => {
    clearTimeout(refreshTimer.current);
    refreshTimer.current = setTimeout(() => void load(), 300);
  }, [load]);
  useEffect(() => () => clearTimeout(refreshTimer.current), []);
  useRealtimeEvent(REALTIME_EVENTS.MESSAGE_NEW, scheduleRefresh);
  useRealtimeEvent(REALTIME_EVENTS.MESSAGE_DELETED, scheduleRefresh);
  const unreadKey = unread ? `${unread.inbox}:${unread.requests}` : "";
  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    scheduleRefresh();
  }, [unreadKey, reconnects, scheduleRefresh]);

  async function loadMore() {
    if (state.status !== "ready") return;
    setLoadingMore(true);
    try {
      const next = state.page + 1;
      const res = await browserApi.conversations.list({ folder, page: next });
      setState((current) =>
        current.status === "ready"
          ? {
              status: "ready",
              items: mergeFirstPage(res.data, current.items).sort((a, b) =>
                (b.lastMessage?.createdAt ?? "").localeCompare(a.lastMessage?.createdAt ?? ""),
              ),
              page: next,
              totalPages: res.meta.totalPages,
            }
          : current,
      );
    } catch {
      // Giữ danh sách đang có; bấm lại để thử tiếp
    } finally {
      setLoadingMore(false);
    }
  }

  const tabs = [
    { value: CONVERSATION_FOLDERS.INBOX, label: CHAT_MESSAGES.INBOX, count: unread?.inbox ?? 0 },
    {
      value: CONVERSATION_FOLDERS.REQUESTS,
      label: CHAT_MESSAGES.REQUESTS,
      count: unread?.requests ?? 0,
    },
  ];

  return (
    <section
      aria-labelledby="chat-list-title"
      className="glass flex h-full min-h-0 animate-rise-in flex-col rounded-xl"
    >
      <div className="flex flex-col gap-3 px-4 pt-4 pb-3">
        <h1 id="chat-list-title" className="text-xl font-semibold">
          {CHAT_MESSAGES.PAGE_TITLE}
        </h1>
        <div
          role="tablist"
          aria-label={CHAT_MESSAGES.PAGE_TITLE}
          className="glass-button flex gap-1 rounded-full p-1"
        >
          {tabs.map((tab) => {
            const selected = folder === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls="chat-list-panel"
                onClick={() => {
                  if (selected) return;
                  setFolder(tab.value);
                  setState({ status: "loading" });
                }}
                className={cn(
                  "inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 text-sm font-medium transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none max-sm:h-11",
                  selected ? "glass-primary" : "hover:bg-glass-button-hover",
                )}
              >
                {tab.label}
                {tab.count > 0 && (
                  <span className="tabular-nums">
                    <span aria-hidden="true">({numberFormat.format(tab.count)})</span>
                    <span className="sr-only">, {numberFormat.format(tab.count)} chưa đọc</span>
                  </span>
                )}
              </button>
            );
          })}
        </div>
        {folder === CONVERSATION_FOLDERS.REQUESTS && (
          <p className="text-sm text-muted-foreground">{CHAT_MESSAGES.REQUESTS_HINT}</p>
        )}
      </div>

      <div
        id="chat-list-panel"
        role="tabpanel"
        className="min-h-0 flex-1 overflow-y-auto px-2 pb-2"
      >
        {state.status === "loading" && <ConversationListSkeleton />}
        {state.status === "error" && (
          <div role="alert" className="flex flex-col items-center gap-3 px-4 py-10 text-center">
            <p className="text-base text-muted-foreground">{CHAT_MESSAGES.LOAD_ERROR}</p>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setState({ status: "loading" });
                void load();
              }}
            >
              {CHAT_MESSAGES.RETRY}
            </Button>
          </div>
        )}
        {state.status === "ready" && state.items.length === 0 && (
          <p className="px-4 py-10 text-center text-base text-muted-foreground">
            {folder === CONVERSATION_FOLDERS.INBOX
              ? CHAT_MESSAGES.EMPTY_INBOX
              : CHAT_MESSAGES.EMPTY_REQUESTS}
          </p>
        )}
        {state.status === "ready" && state.items.length > 0 && (
          <>
            <ul className="flex flex-col gap-0.5">
              {state.items.map((item) => (
                <ConversationRow
                  key={item.id}
                  item={item}
                  meId={meId}
                  now={now}
                  active={item.id === activeId}
                />
              ))}
            </ul>
            {state.page < state.totalPages && (
              <div className="flex justify-center py-3">
                <Button type="button" variant="outline" loading={loadingMore} onClick={loadMore}>
                  {CHAT_MESSAGES.MORE_CONVERSATIONS}
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}

function ConversationRow({
  item,
  meId,
  now,
  active,
}: {
  item: ConversationItem;
  meId: string;
  now: Date;
  active: boolean;
}) {
  const unread = item.unreadCount > 0;
  const time = item.lastMessage ? formatRelativeTime(item.lastMessage.createdAt, now) : null;

  return (
    <li>
      <Link
        href={`/tin-nhan/${item.id}`}
        aria-current={active ? "page" : undefined}
        className={cn(
          "grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-lg px-2 py-2.5 transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
          active ? "bg-glass-button-hover" : "hover:bg-glass-button",
        )}
      >
        <Avatar className="size-12 text-base font-semibold">
          <AvatarImage src={userAvatarSrc(item.other) ?? undefined} alt="" />
          <AvatarFallback>{initials(item.other.name)}</AvatarFallback>
        </Avatar>
        <span className="flex min-w-0 flex-col">
          <span className={cn("truncate text-base", unread ? "font-bold" : "font-semibold")}>
            {item.other.name}
          </span>
          <span
            className={cn(
              "truncate text-sm",
              unread ? "font-semibold text-foreground" : "text-muted-foreground",
            )}
          >
            {previewText(item, meId)}
          </span>
        </span>
        <span className="flex flex-col items-end gap-1 self-start pt-0.5">
          {time && <span className="text-xs whitespace-nowrap text-muted-foreground">{time}</span>}
          {unread && (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-xs font-semibold text-destructive-foreground tabular-nums">
              <span aria-hidden="true">{item.unreadCount > 99 ? "99+" : item.unreadCount}</span>
              <span className="sr-only">{numberFormat.format(item.unreadCount)} tin chưa đọc</span>
            </span>
          )}
        </span>
      </Link>
    </li>
  );
}

export function ConversationListSkeleton() {
  return (
    <ul aria-hidden="true" className="flex flex-col gap-0.5">
      {Array.from({ length: 6 }, (_, index) => (
        <li
          key={index}
          className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 px-2 py-2.5"
        >
          <Skeleton className="size-12 rounded-full" />
          <span className="flex flex-col gap-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3.5 w-48 max-w-full" />
          </span>
        </li>
      ))}
    </ul>
  );
}
