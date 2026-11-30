"use client";

import {
  type ConversationDetail,
  LIMITS,
  type MessageItem,
  REALTIME_EVENTS,
  REALTIME_TIMING,
  type SendMessageInput,
} from "@xom-nho/api";
import { isApiError } from "@xom-nho/api/api-client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRealtime, useRealtimeEvent } from "@/features/realtime";
import { browserApi } from "@/lib/browser-api";
import { mergeMessages, recallMessage } from "../lib/chat-messages";

export type ConversationStatus = "loading" | "error" | "not-found" | "ready";

const isAbort = (error: unknown) => error instanceof Error && error.name === "AbortError";

/**
 * Một cuộc trò chuyện đang mở (component dùng hook này phải có `key={id}`) (docs/tinh-nang.md mục 5, docs/api.md mục "Sự kiện thời gian thực"):
 * - Tải chi tiết và 30 tin mới nhất; "Xem tin cũ hơn" tải tiếp theo con trỏ `before`.
 * - Nghe `message:new`, `message:deleted`, `message:read`, `typing` của cuộc này.
 * - Nối lại sau khi rớt mạng: tải bù bằng `after=<tin cuối>` cho tới hết, rồi tải lại chi tiết (không mất tin).
 * - Đánh dấu đã đọc khi mở, khi có tin mới của người kia lúc tab đang hiện, và khi quay lại tab.
 */
export function useConversation(id: string, meId: string) {
  const { reconnects, refreshUnread } = useRealtime();
  const [status, setStatus] = useState<ConversationStatus>("loading");
  const [detail, setDetail] = useState<ConversationDetail | null>(null);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [hasOlder, setHasOlder] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [otherTyping, setOtherTyping] = useState(false);

  const messagesRef = useRef(messages);
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const markRead = useCallback(() => {
    if (document.visibilityState !== "visible") return;
    browserApi.conversations
      .markRead(id)
      .then(refreshUnread)
      .catch(() => {
        // Không đánh dấu được (mất mạng): lần mở sau đánh dấu lại
      });
  }, [id, refreshUnread]);

  const load = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const [conversation, page] = await Promise.all([
          browserApi.conversations.get(id, signal),
          browserApi.conversations.messages(id, {}, signal),
        ]);
        setDetail(conversation.data);
        setMessages(mergeMessages([], page.data));
        setHasOlder(page.meta.hasMore);
        setStatus("ready");
        markRead();
      } catch (error) {
        if (isAbort(error)) return;
        setStatus(isApiError(error) && error.status === 404 ? "not-found" : "error");
      }
    },
    [id, markRead],
  );

  // Khung chat dựng lại theo `key={id}` khi đổi cuộc trò chuyện, nên chỉ cần tải một lần lúc mở
  useEffect(() => {
    const controller = new AbortController();
    // `load` chỉ đặt state sau `await` (khi có kết quả), không đặt đồng bộ trong effect
    // oxlint-disable-next-line react/set-state-in-effect
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const retry = useCallback(() => {
    setStatus("loading");
    void load();
  }, [load]);

  async function loadOlder() {
    const oldest = messagesRef.current[0];
    if (!oldest || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const page = await browserApi.conversations.messages(id, { before: oldest.id });
      setMessages((current) => mergeMessages(current, page.data));
      setHasOlder(page.meta.hasMore);
    } catch {
      // Giữ tin đang có; bấm lại để thử tiếp
    } finally {
      setLoadingOlder(false);
    }
  }

  // Nối lại sau khi rớt: tải bù tin bị lỡ và trạng thái (Đã xem, chặn, Tin nhắn chờ)
  const firstReconnect = useRef(reconnects);
  useEffect(() => {
    if (reconnects === firstReconnect.current || status !== "ready") return;
    firstReconnect.current = reconnects;
    let cancelled = false;
    void (async () => {
      try {
        let after = messagesRef.current.at(-1)?.id;
        for (let round = 0; after && round < 10 && !cancelled; round++) {
          const page = await browserApi.conversations.messages(id, {
            after,
            limit: LIMITS.MESSAGES_PAGE_MAX,
          });
          setMessages((current) => mergeMessages(current, page.data));
          after = page.meta.hasMore ? page.data.at(-1)?.id : undefined;
        }
        const conversation = await browserApi.conversations.get(id);
        if (!cancelled) setDetail(conversation.data);
        markRead();
      } catch {
        // Mất mạng lần nữa: lần nối sau tải bù tiếp
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reconnects, status, id, markRead]);

  // "Đang gõ" tự tắt sau 4 giây không nhận thêm
  const typingTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(typingTimer.current), []);

  useRealtimeEvent(REALTIME_EVENTS.MESSAGE_NEW, (payload) => {
    if (payload.conversationId !== id) return;
    setMessages((current) => mergeMessages(current, [payload.message]));
    if (payload.message.senderId !== meId) {
      clearTimeout(typingTimer.current);
      setOtherTyping(false);
      markRead();
    }
  });
  useRealtimeEvent(REALTIME_EVENTS.MESSAGE_DELETED, (payload) => {
    if (payload.conversationId === id) {
      setMessages((current) => recallMessage(current, payload.messageId));
    }
  });
  useRealtimeEvent(REALTIME_EVENTS.MESSAGE_READ, (payload) => {
    if (payload.conversationId !== id || payload.userId === meId) return;
    setDetail((current) => (current ? { ...current, otherLastReadAt: payload.readAt } : current));
  });
  useRealtimeEvent(REALTIME_EVENTS.TYPING, (payload) => {
    if (payload.conversationId !== id || payload.userId === meId) return;
    setOtherTyping(true);
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(
      () => setOtherTyping(false),
      REALTIME_TIMING.TYPING_TIMEOUT_MS,
    );
  });

  // Quay lại tab: đánh dấu đã đọc những tin đến lúc tab ẩn
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible" && status === "ready") markRead();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [markRead, status]);

  /** Gửi tin; lỗi ném ra để ô soạn hiện câu báo và giữ nguyên chữ đã gõ. */
  async function send(input: SendMessageInput): Promise<void> {
    const { data } = await browserApi.conversations.send(id, input);
    setMessages((current) => mergeMessages(current, [data]));
    // Gửi trong Tin nhắn chờ là chấp nhận, gửi sau khi từ chối là mở lại (backend đã đổi trạng thái)
    setDetail((current) => (current ? { ...current, status: "ACTIVE" } : current));
  }

  async function recall(messageId: string): Promise<void> {
    const { data } = await browserApi.conversations.recall(id, messageId);
    setMessages((current) => mergeMessages(current, [data]));
  }

  async function respond(action: "accept" | "decline"): Promise<void> {
    const { data } = await browserApi.conversations[action](id);
    setDetail(data);
    refreshUnread();
  }

  return {
    status,
    detail,
    messages,
    hasOlder,
    loadingOlder,
    otherTyping,
    retry,
    loadOlder,
    send,
    recall,
    respond,
  };
}
