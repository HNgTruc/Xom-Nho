import { CHAT_MESSAGES } from "@xom-nho/api";
import type { Metadata } from "next";
import { ConversationView } from "@/features/messages";

export const metadata: Metadata = {
  title: CHAT_MESSAGES.PAGE_TITLE,
  robots: { index: false, follow: false },
};

export default async function ConversationPage({ params }: PageProps<"/tin-nhan/[id]">) {
  const { id } = await params;
  // `key`: đổi cuộc trò chuyện thì dựng lại khung chat, không mang trạng thái (ô soạn, cuộn) sang cuộc khác
  return <ConversationView key={id} id={id} />;
}
