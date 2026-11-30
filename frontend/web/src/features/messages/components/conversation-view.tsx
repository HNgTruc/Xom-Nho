"use client";

import {
  CHAT_MESSAGES,
  CONVERSATION_STATUSES,
  formatDateTime,
  initials,
  MESSAGE_MESSAGES,
  type MessageItem,
} from "@xom-nho/api";
import { isApiError } from "@xom-nho/api/api-client";
import { Avatar, AvatarFallback, AvatarImage } from "@xom-nho/ui/components/avatar";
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
import { Skeleton } from "@xom-nho/ui/components/skeleton";
import { ArrowLeft, WifiOff } from "lucide-react";
import Link from "next/link";
import { Fragment, useLayoutEffect, useRef, useState } from "react";
import { useRealtime } from "@/features/realtime";
import { userAvatarSrc } from "@/lib/media-url";
import { useConversation } from "../hooks/use-conversation";
import { seenMessageId } from "../lib/chat-messages";
import { MessageBubble } from "./message-bubble";
import { MessageComposer } from "./message-composer";
import { useChatUserId } from "./messages-shell";

/** Hai tin cách nhau quá 15 phút thì chèn dòng giờ ở giữa, như các app chat quen thuộc. */
const TIME_GAP_MS = 15 * 60 * 1000;

function needsTimeLabel(previous: MessageItem | undefined, message: MessageItem): boolean {
  if (!previous) return true;
  return (
    new Date(message.createdAt).getTime() - new Date(previous.createdAt).getTime() > TIME_GAP_MS
  );
}

/** Cách đáy dưới chừng này thì coi như đang xem tin mới nhất: có tin mới thì tự cuộn xuống. */
const NEAR_BOTTOM_PX = 120;

/**
 * Khung chat của một cuộc trò chuyện (docs/tinh-nang.md mục 5): đầu khung (nút quay lại dưới 1024px, ảnh, tên,
 * "đang gõ..."), danh sách tin cuộn bên trong, rồi tùy trạng thái: ô soạn, hộp Chấp nhận / Từ chối (Tin nhắn chờ),
 * hay câu báo không gửi được nữa.
 */
export function ConversationView({ id }: { id: string }) {
  const meId = useChatUserId();
  const { connected, sendTyping } = useRealtime();
  const chat = useConversation(id, meId);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [recallTarget, setRecallTarget] = useState<MessageItem | null>(null);
  const [recallOpen, setRecallOpen] = useState(false);
  const [recallPending, setRecallPending] = useState(false);
  const [recallError, setRecallError] = useState<string | null>(null);
  const [respondPending, setRespondPending] = useState<"accept" | "decline" | null>(null);
  const [respondError, setRespondError] = useState<string | null>(null);
  const [now] = useState(() => new Date());

  // Giữ chỗ cuộn: tải tin cũ thì giữ nguyên tin đang nhìn; tin mới đến khi đang ở đáy (hay lần đầu) thì xuống đáy
  const scrollState = useRef({ height: 0, top: 0, nearBottom: true, firstId: "" });
  const messages = chat.messages;
  useLayoutEffect(() => {
    const element = scrollRef.current;
    if (!element || messages.length === 0) return;
    const before = scrollState.current;
    const firstId = messages[0]?.id ?? "";
    if (before.firstId && firstId !== before.firstId && before.height > 0) {
      // Thêm tin cũ ở trên: dời xuống đúng phần vừa thêm
      element.scrollTop = before.top + (element.scrollHeight - before.height);
    } else if (before.nearBottom) {
      element.scrollTop = element.scrollHeight;
    }
    scrollState.current = {
      height: element.scrollHeight,
      top: element.scrollTop,
      nearBottom: true,
      firstId,
    };
    scrollState.current.nearBottom =
      element.scrollHeight - element.scrollTop - element.clientHeight < NEAR_BOTTOM_PX;
  }, [messages]);

  function onScroll() {
    const element = scrollRef.current;
    if (!element) return;
    scrollState.current.top = element.scrollTop;
    scrollState.current.height = element.scrollHeight;
    scrollState.current.nearBottom =
      element.scrollHeight - element.scrollTop - element.clientHeight < NEAR_BOTTOM_PX;
  }

  async function confirmRecall() {
    if (!recallTarget) return;
    setRecallPending(true);
    setRecallError(null);
    try {
      await chat.recall(recallTarget.id);
      setRecallOpen(false);
    } catch (error) {
      setRecallError(isApiError(error) ? error.message : CHAT_MESSAGES.SEND_FAILED);
    } finally {
      setRecallPending(false);
    }
  }

  async function respond(action: "accept" | "decline") {
    setRespondPending(action);
    setRespondError(null);
    try {
      await chat.respond(action);
    } catch (error) {
      setRespondError(isApiError(error) ? error.message : CHAT_MESSAGES.LOAD_ERROR);
    } finally {
      setRespondPending(null);
    }
  }

  if (chat.status === "loading") return <ConversationViewSkeleton />;
  if (chat.status === "not-found" || chat.status === "error" || !chat.detail) {
    return (
      <section className="glass-strong flex h-full flex-col items-center justify-center gap-4 rounded-xl px-6 text-center">
        <p role="alert" className="text-base text-muted-foreground">
          {chat.status === "not-found" ? MESSAGE_MESSAGES.NOT_FOUND : CHAT_MESSAGES.LOAD_ERROR}
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          {chat.status === "error" && (
            <Button type="button" onClick={chat.retry}>
              {CHAT_MESSAGES.RETRY}
            </Button>
          )}
          <Button asChild variant="outline" className="lg:hidden">
            <Link href="/tin-nhan">{CHAT_MESSAGES.BACK}</Link>
          </Button>
        </div>
      </section>
    );
  }

  const { detail } = chat;
  const other = detail.other;
  const profileHref = other.username ? `/u/${other.username}` : null;
  const seenId = seenMessageId(messages, meId, detail.otherLastReadAt);
  const isRequest = detail.status === CONVERSATION_STATUSES.REQUEST;

  return (
    <section
      aria-labelledby="chat-title"
      className="glass-strong flex h-full min-h-0 animate-rise-in flex-col rounded-xl"
    >
      <header className="flex items-center gap-3 border-b border-border px-3 py-2.5 sm:px-4">
        <Button asChild variant="ghost" size="icon" className="shrink-0 max-sm:size-11 lg:hidden">
          <Link href="/tin-nhan" aria-label={CHAT_MESSAGES.BACK}>
            <ArrowLeft aria-hidden="true" />
          </Link>
        </Button>
        <Avatar className="size-10 text-sm font-semibold">
          <AvatarImage src={userAvatarSrc(other) ?? undefined} alt="" />
          <AvatarFallback>{initials(other.name)}</AvatarFallback>
        </Avatar>
        <div className="flex min-w-0 flex-col">
          <h2 id="chat-title" className="truncate text-base font-semibold">
            {profileHref ? (
              <Link
                href={profileHref}
                className="rounded-sm hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                {other.name}
              </Link>
            ) : (
              other.name
            )}
          </h2>
          {/* Dòng phụ: @tên, đổi thành "đang gõ..." khi người kia gõ (dòng luôn có chữ nên tên không nhảy) */}
          <p aria-hidden="true" className="truncate text-sm text-muted-foreground">
            {chat.otherTyping ? CHAT_MESSAGES.TYPING : other.username ? `@${other.username}` : ""}
          </p>
          <span aria-live="polite" className="sr-only">
            {chat.otherTyping ? `${other.name} ${CHAT_MESSAGES.TYPING}` : ""}
          </span>
        </div>
      </header>

      {!connected && (
        <output className="flex items-center gap-2 border-b border-border px-4 py-2 text-sm text-muted-foreground">
          <WifiOff aria-hidden="true" className="size-4 shrink-0" />
          {CHAT_MESSAGES.RECONNECTING}
        </output>
      )}

      <div
        ref={scrollRef}
        onScroll={onScroll}
        className="min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-4"
      >
        {chat.hasOlder && (
          <div className="flex justify-center pb-3">
            <Button
              type="button"
              variant="outline"
              loading={chat.loadingOlder}
              onClick={chat.loadOlder}
            >
              {CHAT_MESSAGES.OLDER}
            </Button>
          </div>
        )}
        {messages.length === 0 ? (
          <p className="px-4 py-10 text-center text-base text-muted-foreground">
            {CHAT_MESSAGES.START}
          </p>
        ) : (
          <ol
            role="log"
            aria-label={`Tin nhắn với ${other.name}`}
            className="flex flex-col gap-1.5"
          >
            {messages.map((message, index) => (
              <Fragment key={message.id}>
                {needsTimeLabel(messages[index - 1], message) && (
                  <li aria-hidden="true" className="py-2 text-center text-xs text-muted-foreground">
                    {formatDateTime(message.createdAt, now)}
                  </li>
                )}
                <MessageBubble
                  message={message}
                  mine={message.senderId === meId}
                  otherName={other.name}
                  seen={message.id === seenId}
                  now={now}
                  onRecall={(target) => {
                    setRecallTarget(target);
                    setRecallError(null);
                    setRecallOpen(true);
                  }}
                />
              </Fragment>
            ))}
          </ol>
        )}
      </div>

      {isRequest && (
        <div className="flex flex-col gap-3 border-t border-border px-4 py-3">
          <p className="text-base">
            <span className="font-semibold">{other.name}</span> {CHAT_MESSAGES.REQUEST_BODY}
          </p>
          <FormAlert message={respondError} />
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              className="max-sm:h-11 max-sm:flex-1"
              loading={respondPending === "accept"}
              disabled={respondPending !== null}
              onClick={() => respond("accept")}
            >
              {CHAT_MESSAGES.ACCEPT}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="max-sm:h-11 max-sm:flex-1"
              loading={respondPending === "decline"}
              disabled={respondPending !== null}
              onClick={() => respond("decline")}
            >
              {CHAT_MESSAGES.DECLINE}
            </Button>
          </div>
        </div>
      )}
      {detail.status === CONVERSATION_STATUSES.DECLINED && detail.canSend && (
        <p className="border-t border-border px-4 pt-3 text-sm text-muted-foreground">
          {CHAT_MESSAGES.DECLINED}
        </p>
      )}
      {detail.canSend ? (
        <MessageComposer onSend={chat.send} onTyping={() => sendTyping(id)} />
      ) : (
        <p className="border-t border-border px-4 py-4 text-center text-base text-muted-foreground">
          {CHAT_MESSAGES.CANNOT_SEND}
        </p>
      )}

      <Dialog open={recallOpen} onOpenChange={(next) => !recallPending && setRecallOpen(next)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{CHAT_MESSAGES.RECALL_TITLE}</DialogTitle>
            <DialogDescription>{CHAT_MESSAGES.RECALL_BODY}</DialogDescription>
          </DialogHeader>
          <FormAlert message={recallError} />
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={recallPending}
              onClick={() => setRecallOpen(false)}
            >
              {CHAT_MESSAGES.KEEP}
            </Button>
            <Button
              type="button"
              variant="destructive"
              loading={recallPending}
              onClick={confirmRecall}
            >
              {CHAT_MESSAGES.RECALL_CONFIRM}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}

export function ConversationViewSkeleton() {
  return (
    <div aria-hidden="true" className="glass-strong flex h-full flex-col rounded-xl">
      <div className="flex items-center gap-3 border-b border-border px-4 py-2.5">
        <Skeleton className="size-10 rounded-full" />
        <Skeleton className="h-4 w-36" />
      </div>
      <div className="flex flex-1 flex-col justify-end gap-2 px-4 py-4">
        <Skeleton className="h-10 w-48 rounded-2xl" />
        <Skeleton className="h-10 w-64 self-end rounded-2xl" />
        <Skeleton className="h-16 w-56 rounded-2xl" />
        <Skeleton className="h-10 w-40 self-end rounded-2xl" />
      </div>
      <div className="border-t border-border px-4 py-3">
        <Skeleton className="h-11 w-full rounded-full" />
      </div>
    </div>
  );
}

/** Bên phải khi chưa chọn cuộc trò chuyện nào (chỉ từ 1024px; nhỏ hơn thì chỉ thấy danh sách). */
export function ChatPlaceholder() {
  return (
    <section className="glass flex h-full items-center justify-center rounded-xl px-6 text-center">
      <p className="text-base text-muted-foreground">{CHAT_MESSAGES.PICK}</p>
    </section>
  );
}
