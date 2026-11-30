"use client";

import {
  CHAT_MESSAGES,
  formatDateTime,
  MEDIA_KINDS,
  MESSAGE_MESSAGES,
  type MessageItem,
} from "@xom-nho/api";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@xom-nho/ui/components/dropdown-menu";
import { cn } from "@xom-nho/ui/lib/utils";
import { Ellipsis, Undo2 } from "lucide-react";
import Image from "next/image";
import { mediaUrl } from "@/lib/media-url";

/**
 * Một tin trong khung chat. Tin của mình bên phải nền `primary`, của người kia bên trái nền `muted` (màu đặc, đủ
 * tương phản trên tấm kính). Chữ là chữ thường: hiện như văn bản, giữ xuống dòng, không render HTML hay Markdown.
 * Tin đã thu hồi chỉ còn dòng "Tin nhắn đã thu hồi" viền đứt. Tin của mình có nút "…" mở menu Thu hồi.
 */
export function MessageBubble({
  message,
  mine,
  otherName,
  seen,
  now,
  onRecall,
}: {
  message: MessageItem;
  mine: boolean;
  otherName: string;
  seen: boolean;
  /** Mốc để bỏ năm khi cùng năm */
  now: Date;
  onRecall: (message: MessageItem) => void;
}) {
  const recalled = Boolean(message.deletedAt);
  const sender = mine ? CHAT_MESSAGES.YOU : otherName;
  const time = formatDateTime(message.createdAt, now);

  return (
    <li className={cn("group flex flex-col gap-1", mine ? "items-end" : "items-start")}>
      <div
        className={cn("flex max-w-[min(85%,36rem)] items-center gap-1", mine && "flex-row-reverse")}
      >
        <div
          title={time}
          className={cn(
            "flex min-w-0 flex-col gap-1.5 rounded-2xl text-base",
            recalled
              ? "border border-dashed border-input px-3.5 py-2 text-muted-foreground italic"
              : mine
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-foreground",
            !recalled && (message.content ? "px-3.5 py-2" : "p-1"),
          )}
        >
          <span className="sr-only">
            {sender}, {time}:
          </span>
          {recalled ? (
            MESSAGE_MESSAGES.RECALLED
          ) : (
            <>
              {message.media.length > 0 && (
                <div className={cn("grid gap-1", message.media.length > 1 && "grid-cols-2")}>
                  {message.media.map((media, index) =>
                    media.kind === MEDIA_KINDS.VIDEO ? (
                      // Video người dùng tự gửi, không có file phụ đề để gắn <track>
                      // oxlint-disable-next-line jsx-a11y/media-has-caption
                      <video
                        key={media.id}
                        src={mediaUrl(media.id)}
                        controls
                        preload="metadata"
                        playsInline
                        aria-label={`Video ${sender} gửi`}
                        className="max-h-80 w-full rounded-xl bg-black"
                      />
                    ) : (
                      <a
                        key={media.id}
                        href={mediaUrl(media.id)}
                        target="_blank"
                        rel="noopener"
                        className="block rounded-xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                      >
                        <Image
                          src={mediaUrl(media.id)}
                          alt={`Ảnh ${index + 1} ${sender} gửi`}
                          width={640}
                          height={480}
                          unoptimized
                          className="h-auto max-h-80 w-full rounded-xl bg-background object-cover"
                        />
                      </a>
                    ),
                  )}
                </div>
              )}
              {message.content && (
                <p className="break-words whitespace-pre-wrap">{message.content}</p>
              )}
            </>
          )}
        </div>

        {mine && !recalled && (
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger
              aria-label={CHAT_MESSAGES.MESSAGE_OPTIONS}
              className="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-[opacity,background-color] duration-200 hover:bg-glass-button focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none data-[state=open]:opacity-100 max-sm:size-11 sm:opacity-0 sm:group-hover:opacity-100 [&_svg]:size-5"
            >
              <Ellipsis aria-hidden="true" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align={mine ? "end" : "start"}>
              <DropdownMenuItem onSelect={() => onRecall(message)}>
                <Undo2 aria-hidden="true" />
                {CHAT_MESSAGES.RECALL}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      {seen && <span className="px-1 text-xs text-muted-foreground">{CHAT_MESSAGES.SEEN}</span>}
    </li>
  );
}
