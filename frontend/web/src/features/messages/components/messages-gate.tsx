import type { ReactNode } from "react";
import { requireUser } from "@/features/auth";
import { MessagesShell } from "./messages-shell";

/**
 * Kiểm tra phiên ở server rồi dựng khung tin nhắn với id của mình. Chưa đăng nhập (phiên hết hạn) thì sang trang
 * đăng nhập rồi quay lại `/tin-nhan`. Đọc cookie nên nằm trong `<Suspense>`.
 */
export async function MessagesGate({ children }: { children: ReactNode }) {
  const me = await requireUser("/tin-nhan");
  return <MessagesShell meId={me.id}>{children}</MessagesShell>;
}
