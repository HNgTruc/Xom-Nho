import { CHAT_MESSAGES } from "@xom-nho/api";
import type { Metadata } from "next";
import { ChatPlaceholder } from "@/features/messages";

export const metadata: Metadata = {
  title: CHAT_MESSAGES.PAGE_TITLE,
  robots: { index: false, follow: false },
};

export default function MessagesPage() {
  return <ChatPlaceholder />;
}
