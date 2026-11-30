"use client";

import { cn } from "@xom-nho/ui/lib/utils";
import { useSelectedLayoutSegment } from "next/navigation";
import { createContext, type ReactNode, use } from "react";
import { ConversationList } from "./conversation-list";

const ChatUserContext = createContext<string | null>(null);

/** Id người đang đăng nhập trong trang tin nhắn (để biết tin nào là của mình). */
export function useChatUserId(): string {
  const value = use(ChatUserContext);
  if (!value) throw new Error("Cần bọc trong <MessagesShell>");
  return value;
}

/**
 * Khung trang `/tin-nhan` (chốt 2026-11-30): từ 1024px hai cột, danh sách bên trái 360px, khung chat bên phải; nhỏ
 * hơn thì thấy một trong hai (đang mở một cuộc trò chuyện thì chỉ có khung chat, có nút quay lại). Danh sách nằm
 * ở layout nên đổi cuộc trò chuyện không tải lại danh sách.
 * Cao bằng phần màn hình dưới header để chỉ khung tin cuộn, ô soạn luôn ở đáy.
 */
export function MessagesShell({ meId, children }: { meId: string; children: ReactNode }) {
  const openId = useSelectedLayoutSegment();

  return (
    <ChatUserContext value={meId}>
      <main className="flex w-full min-w-0 flex-1 px-2 pt-3 pb-2 sm:px-4 sm:pt-4 sm:pb-4 lg:px-6">
        <div className="mx-auto grid h-[calc(100dvh-8.5rem)] min-h-[28rem] w-full max-w-[1320px] min-w-0 gap-3 sm:h-[calc(100dvh-10rem)] lg:h-[calc(100dvh-7.5rem)] lg:grid-cols-[360px_minmax(0,1fr)]">
          <div className={cn("min-h-0 min-w-0", openId && "max-lg:hidden")}>
            <ConversationList activeId={openId} />
          </div>
          <div className={cn("min-h-0 min-w-0", !openId && "max-lg:hidden")}>{children}</div>
        </div>
      </main>
    </ChatUserContext>
  );
}
