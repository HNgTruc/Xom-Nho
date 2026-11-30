import type { ReactNode } from "react";
import { Suspense } from "react";
import { MessagesGate, MessagesShellSkeleton } from "@/features/messages";

export default function MessagesLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<MessagesShellSkeleton />}>
      <MessagesGate>{children}</MessagesGate>
    </Suspense>
  );
}
