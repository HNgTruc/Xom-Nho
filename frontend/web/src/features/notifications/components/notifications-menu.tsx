"use client";

import {
  formatRelativeTime,
  initials,
  NOTIFICATION_MESSAGES,
  type NotificationItem,
  notificationText,
  REALTIME_EVENTS,
} from "@xom-nho/api";
import { Avatar, AvatarFallback, AvatarImage } from "@xom-nho/ui/components/avatar";
import { DropdownMenuItem } from "@xom-nho/ui/components/dropdown-menu";
import { Skeleton } from "@xom-nho/ui/components/skeleton";
import { cn } from "@xom-nho/ui/lib/utils";
import { Bell, LoaderCircle, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { HeaderPanel } from "@/components/layout/header-panel";
import { useRealtime, useRealtimeEvent } from "@/features/realtime";
import { browserApi } from "@/lib/browser-api";
import { userAvatarSrc } from "@/lib/media-url";
import { notificationHref } from "../lib/notification-href";

type PanelState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; items: NotificationItem[]; hasMore: boolean; now: Date };

const isAbort = (error: unknown) => error instanceof Error && error.name === "AbortError";

/**
 * Nút Thông báo ở header (docs/tinh-nang.md mục 6, chốt 2026-11-30: chỉ có bảng này, không có trang riêng).
 * Số chưa đọc cập nhật ngay qua `notification:new`. Mở bảng thì tải 20 thông báo mới nhất, cuộn tới cuối tự tải
 * thêm; có thông báo mới lúc bảng đang mở thì hiện lên đầu. Bấm một thông báo: đánh dấu đã đọc rồi mở chỗ liên
 * quan. "Đánh dấu tất cả đã đọc" ở cạnh tiêu đề.
 */
export function NotificationsMenu() {
  const { notificationsUnread, setNotificationsUnread } = useRealtime();
  const [state, setState] = useState<PanelState>({ status: "idle" });
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const request = useRef<AbortController | null>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const unread = notificationsUnread ?? 0;

  useEffect(() => () => request.current?.abort(), []);

  function onOpenChange(open: boolean) {
    if (!open) return;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setMoreError(false);
    setState((current) => (current.status === "ready" ? current : { status: "loading" }));
    browserApi.notifications
      .list({}, controller.signal)
      .then((res) =>
        setState({ status: "ready", items: res.data, hasMore: res.meta.hasMore, now: new Date() }),
      )
      .catch((error: unknown) => {
        if (!isAbort(error)) setState({ status: "error" });
      });
  }

  async function loadMore() {
    if (state.status !== "ready" || !state.hasMore || loadingMore) return;
    const last = state.items.at(-1);
    if (!last) return;
    setLoadingMore(true);
    setMoreError(false);
    try {
      const res = await browserApi.notifications.list({ before: last.id });
      setState((current) => {
        if (current.status !== "ready") return current;
        const ids = new Set(current.items.map((item) => item.id));
        return {
          ...current,
          items: [...current.items, ...res.data.filter((item) => !ids.has(item.id))],
          hasMore: res.meta.hasMore,
        };
      });
    } catch {
      setMoreError(true);
    } finally {
      setLoadingMore(false);
    }
  }

  // Cuộn tới cuối bảng: tự tải thêm
  const loadMoreRef = useRef(loadMore);
  useEffect(() => {
    loadMoreRef.current = loadMore;
  });
  const ready = state.status === "ready";
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!ready || !sentinel) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) void loadMoreRef.current();
    });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [ready]);

  // Thông báo mới (hay thông báo thích gộp vừa có thêm người) lên đầu danh sách đang mở
  useRealtimeEvent(REALTIME_EVENTS.NOTIFICATION_NEW, ({ notification }) => {
    setState((current) =>
      current.status === "ready"
        ? {
            ...current,
            items: [notification, ...current.items.filter((item) => item.id !== notification.id)],
            now: new Date(),
          }
        : current,
    );
  });

  function markRead(item: NotificationItem) {
    if (item.readAt) return;
    // Chạy khi bấm thông báo (không phải lúc vẽ)
    // oxlint-disable-next-line react/purity
    const readAt = new Date().toISOString();
    setState((current) =>
      current.status === "ready"
        ? {
            ...current,
            items: current.items.map((other) =>
              other.id === item.id ? { ...other, readAt } : other,
            ),
          }
        : current,
    );
    setNotificationsUnread(Math.max(unread - 1, 0));
    browserApi.notifications.markRead(item.id).catch(() => {
      // Không đánh dấu được: lần mở sau vẫn là chưa đọc
    });
  }

  async function markAllRead() {
    setMarkingAll(true);
    try {
      await browserApi.notifications.markAllRead();
      const readAt = new Date().toISOString();
      setState((current) =>
        current.status === "ready"
          ? {
              ...current,
              items: current.items.map((item) => ({ ...item, readAt: item.readAt ?? readAt })),
            }
          : current,
      );
      setNotificationsUnread(0);
    } catch {
      // Giữ nguyên; bấm lại để thử
    } finally {
      setMarkingAll(false);
    }
  }

  let items;
  if (state.status === "idle" || state.status === "loading") {
    items = <NotificationsSkeleton />;
  } else if (state.status === "error") {
    items = (
      <DropdownMenuItem
        disabled
        className="justify-center py-6 text-center text-sm whitespace-normal text-muted-foreground data-disabled:opacity-100"
      >
        {NOTIFICATION_MESSAGES.LOAD_ERROR}
      </DropdownMenuItem>
    );
  } else if (state.items.length > 0) {
    items = (
      <div className="max-h-[min(70vh,28rem)] overflow-y-auto">
        {state.items.map((item) => (
          <NotificationRow
            key={item.id}
            item={item}
            now={state.now}
            onOpen={() => markRead(item)}
          />
        ))}
        <div ref={sentinelRef} className="flex h-8 items-center justify-center">
          {loadingMore && (
            <LoaderCircle
              aria-hidden="true"
              className="size-4 animate-spin text-muted-foreground"
            />
          )}
          {moreError && (
            <span className="text-xs text-muted-foreground">
              {NOTIFICATION_MESSAGES.LOAD_MORE_ERROR}
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <HeaderPanel
      label={NOTIFICATION_MESSAGES.TITLE}
      title={NOTIFICATION_MESSAGES.TITLE}
      icon={<Bell aria-hidden="true" />}
      unread={unread}
      emptyMessage={NOTIFICATION_MESSAGES.EMPTY}
      items={items}
      onOpenChange={onOpenChange}
      titleAction={
        unread > 0 ? (
          <button
            type="button"
            onClick={() => void markAllRead()}
            disabled={markingAll}
            className="inline-flex h-10 shrink-0 cursor-pointer items-center rounded-full px-2 text-sm whitespace-nowrap font-medium text-link underline-offset-4 transition-colors duration-200 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-wait disabled:opacity-60"
          >
            {NOTIFICATION_MESSAGES.MARK_ALL_READ}
          </button>
        ) : undefined
      }
    />
  );
}

function NotificationRow({
  item,
  now,
  onOpen,
}: {
  item: NotificationItem;
  now: Date;
  onOpen: () => void;
}) {
  const { actorName, text } = notificationText(item);
  const unread = !item.readAt;
  const fromAdmin = item.actor === null;
  const href = notificationHref(item);

  const content = (
    <>
      {fromAdmin ? (
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-foreground">
          <ShieldCheck aria-hidden="true" className="size-5" />
          <span className="sr-only">{NOTIFICATION_MESSAGES.ADMIN}</span>
        </span>
      ) : (
        <Avatar className="size-10 text-sm font-semibold">
          <AvatarImage src={userAvatarSrc(item.actor!) ?? undefined} alt="" />
          <AvatarFallback>{initials(item.actor!.name)}</AvatarFallback>
        </Avatar>
      )}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span
          className={cn(
            "text-sm whitespace-normal",
            unread ? "text-foreground" : "text-muted-foreground",
          )}
        >
          {actorName && <span className="font-semibold text-foreground">{actorName} </span>}
          {text}
        </span>
        <span className="text-xs text-muted-foreground">
          {formatRelativeTime(item.createdAt, now)}
          {unread && <span className="sr-only">, {NOTIFICATION_MESSAGES.UNREAD}</span>}
        </span>
      </span>
      {unread && (
        <span aria-hidden="true" className="mt-1.5 size-2.5 shrink-0 rounded-full bg-link" />
      )}
    </>
  );

  // Bài đã bị trưởng xóm xóa: không có chỗ để mở, bấm chỉ đánh dấu đã đọc và giữ bảng mở
  if (!href) {
    return (
      <DropdownMenuItem
        className="items-start gap-3 py-2.5"
        onSelect={(event) => {
          event.preventDefault();
          onOpen();
        }}
      >
        {content}
      </DropdownMenuItem>
    );
  }

  return (
    <DropdownMenuItem asChild className="items-start gap-3 py-2.5" onSelect={onOpen}>
      <Link href={href}>{content}</Link>
    </DropdownMenuItem>
  );
}

function NotificationsSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-1 p-1">
      {Array.from({ length: 3 }, (_, index) => (
        <div key={index} className="flex items-start gap-3 px-2 py-2">
          <Skeleton className="size-10 rounded-full" />
          <div className="flex flex-1 flex-col gap-1.5">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-3.5 w-20" />
          </div>
        </div>
      ))}
    </div>
  );
}
