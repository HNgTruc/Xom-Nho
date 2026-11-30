"use client";

import {
  type ClientToServerEvents,
  REALTIME_EVENTS,
  type ServerToClientEvents,
  type ServerToClientPayloads,
  type UnreadCounts,
} from "@xom-nho/api";
import {
  createContext,
  type ReactNode,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { io, type Socket } from "socket.io-client";
import { browserApi } from "@/lib/browser-api";
import { PUBLIC_API_URL } from "@/lib/env";
import { useDocumentTitleCount } from "../hooks/use-document-title-count";

type RealtimeSocket = Socket<ServerToClientEvents, ClientToServerEvents>;
type Listener<E extends keyof ServerToClientPayloads> = (
  payload: ServerToClientPayloads[E],
) => void;

interface RealtimeContextValue {
  /** Đang nối với server; `false` thì giao diện báo "Mất kết nối" ở chỗ cần */
  connected: boolean;
  /** Tăng mỗi lần nối lại sau khi rớt: component tải bù tin bị lỡ khi số này đổi (ADR 0006) */
  reconnects: number;
  /** Số cuộc trò chuyện có tin chưa đọc (nút Tin nhắn ở header); `null` khi chưa tải */
  unread: UnreadCounts | null;
  /** Tải lại số chưa đọc (sau khi đọc một cuộc trò chuyện) */
  refreshUnread: () => void;
  /** Số thông báo chưa đọc (nút chuông); `null` khi chưa tải */
  notificationsUnread: number | null;
  /** Đặt số thông báo chưa đọc sau khi đánh dấu đã đọc trong bảng chuông */
  setNotificationsUnread: (count: number) => void;
  subscribe: <E extends keyof ServerToClientPayloads>(
    event: E,
    listener: Listener<E>,
  ) => () => void;
  /** Báo "đang gõ"; server tự bỏ qua khi không được phép hoặc gửi dày quá */
  sendTyping: (conversationId: string) => void;
}

const RealtimeContext = createContext<RealtimeContextValue | null>(null);

/** Chờ trước khi thử nối lại khi server từ chối (token hết hạn, mạng chập chờn): 5 giây, gấp đôi tới 60 giây. */
const RETRY_MIN_MS = 5000;
const RETRY_MAX_MS = 60_000;

/**
 * Kết nối Socket.IO dùng chung cho mọi trang của thành viên (ADR 0006, docs/api.md mục "Sự kiện thời gian thực").
 * Mỗi lần nối (kể cả nối lại) lấy token mới qua `POST /realtime/token` (chốt 2026-11-30). Khách hay phiên hết hạn
 * thì lấy token lỗi, server từ chối, ở đây thử lại thưa dần và không báo gì.
 *
 * Giữ luôn số tin nhắn và số thông báo chưa đọc: tải khi nối, cập nhật khi có `message:new`, `notification:new`, và
 * khi component báo đã đọc. Tiêu đề tab hiện tổng số chưa đọc ("(2) Xóm Nhỏ").
 *
 * Component nghe sự kiện qua `subscribe` (sổ đăng ký trong provider, socket phát vào bằng `onAny`): effect của
 * component con chạy trước effect tạo socket ở đây, nên không gắn thẳng listener vào socket.
 */
export function RealtimeProvider({ children }: { children: ReactNode }) {
  const socketRef = useRef<RealtimeSocket | null>(null);
  const [connected, setConnected] = useState(false);
  const [reconnects, setReconnects] = useState(0);
  const [unread, setUnread] = useState<UnreadCounts | null>(null);
  const [notificationsUnread, setNotificationsUnread] = useState<number | null>(null);
  const listeners = useRef(new Map<string, Set<(payload: never) => void>>());

  const unreadRequest = useRef<AbortController | null>(null);
  const refreshUnread = useCallback(() => {
    unreadRequest.current?.abort();
    const controller = new AbortController();
    unreadRequest.current = controller;
    browserApi.conversations
      .unread(controller.signal)
      .then((res) => setUnread(res.data))
      .catch(() => {
        // Lỗi mạng hay hết phiên: giữ số cũ, lần sau tải lại
      });
    browserApi.notifications
      .unread(controller.signal)
      .then((res) => setNotificationsUnread(res.data.count))
      .catch(() => {
        // Như trên
      });
  }, []);

  useEffect(() => {
    const socket: RealtimeSocket = io(PUBLIC_API_URL, {
      transports: ["websocket"],
      autoConnect: false,
      // Gọi lại mỗi lần bắt tay: token chỉ sống 60 giây
      auth: (callback) => {
        browserApi.realtime
          .token()
          .then((res) => callback({ token: res.data.token }))
          .catch(() => callback({}));
      },
    });
    socketRef.current = socket;

    let everConnected = false;
    let retryMs = RETRY_MIN_MS;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;

    socket.on("connect", () => {
      setConnected(true);
      retryMs = RETRY_MIN_MS;
      if (everConnected) setReconnects((value) => value + 1);
      everConnected = true;
      refreshUnread();
    });
    socket.on("disconnect", () => setConnected(false));
    // Server từ chối khi bắt tay (hoặc ngắt chủ động khi bị cấm): socket.io không tự thử lại, nên tự hẹn giờ
    socket.on("connect_error", () => {
      if (socket.active) return;
      clearTimeout(retryTimer);
      retryTimer = setTimeout(() => socket.connect(), retryMs);
      retryMs = Math.min(retryMs * 2, RETRY_MAX_MS);
    });
    socket.on(REALTIME_EVENTS.MESSAGE_NEW, refreshUnread);
    socket.on(REALTIME_EVENTS.NOTIFICATION_NEW, (payload) =>
      setNotificationsUnread(payload.unreadCount),
    );
    // Chuyển mọi sự kiện server gửi xuống tới các component đã đăng ký
    socket.onAny((event: string, payload: unknown) => {
      for (const listener of listeners.current.get(event) ?? []) listener(payload as never);
    });

    socket.connect();
    refreshUnread();

    return () => {
      clearTimeout(retryTimer);
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
      unreadRequest.current?.abort();
    };
  }, [refreshUnread]);

  const subscribe = useCallback(
    <E extends keyof ServerToClientPayloads>(event: E, listener: Listener<E>) => {
      const set = listeners.current.get(event) ?? new Set();
      listeners.current.set(event, set);
      // Sổ đăng ký giữ listener của mọi sự kiện; ép kiểu ở một chỗ duy nhất
      const handler = listener as (payload: never) => void;
      set.add(handler);
      return () => {
        set.delete(handler);
      };
    },
    [],
  );

  const sendTyping = useCallback((conversationId: string) => {
    const socket = socketRef.current;
    if (socket?.connected) socket.emit(REALTIME_EVENTS.TYPING, { conversationId });
  }, []);

  useDocumentTitleCount((unread ? unread.inbox + unread.requests : 0) + (notificationsUnread ?? 0));

  const value = useMemo(
    () => ({
      connected,
      reconnects,
      unread,
      refreshUnread,
      notificationsUnread,
      setNotificationsUnread,
      subscribe,
      sendTyping,
    }),
    [connected, reconnects, unread, refreshUnread, notificationsUnread, subscribe, sendTyping],
  );
  return <RealtimeContext value={value}>{children}</RealtimeContext>;
}

export function useRealtime(): RealtimeContextValue {
  const value = use(RealtimeContext);
  if (!value) throw new Error("Cần bọc trong <RealtimeProvider>");
  return value;
}

/**
 * Nghe một sự kiện server gửi xuống trong suốt vòng đời component. `listener` đổi mỗi lần vẽ cũng không đăng ký
 * lại (giữ bản mới nhất trong ref).
 */
export function useRealtimeEvent<E extends keyof ServerToClientPayloads>(
  event: E,
  listener: Listener<E>,
): void {
  const { subscribe } = useRealtime();
  const latest = useRef(listener);
  useEffect(() => {
    latest.current = listener;
  });
  useEffect(() => subscribe(event, (payload) => latest.current(payload)), [event, subscribe]);
}
