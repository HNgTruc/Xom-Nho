import { ConversationListSkeleton } from "./conversation-list";
import { ConversationViewSkeleton } from "./conversation-view";

/** Giữ chỗ khi đang kiểm tra phiên: cùng khung hai cột như trang thật để không xô bố cục. */
export function MessagesShellSkeleton() {
  return (
    <main className="flex w-full min-w-0 flex-1 px-2 pt-3 pb-2 sm:px-4 sm:pt-4 sm:pb-4 lg:px-6">
      <div className="mx-auto grid h-[calc(100dvh-8.5rem)] min-h-[28rem] w-full max-w-[1320px] gap-3 sm:h-[calc(100dvh-10rem)] lg:h-[calc(100dvh-7.5rem)] lg:grid-cols-[360px_minmax(0,1fr)]">
        <div className="glass rounded-xl px-2 pt-4">
          <ConversationListSkeleton />
        </div>
        <div className="max-lg:hidden">
          <ConversationViewSkeleton />
        </div>
      </div>
    </main>
  );
}
