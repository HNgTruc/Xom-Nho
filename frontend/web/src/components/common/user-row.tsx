import type { UserSummary } from "@xom-nho/api";
import { initials } from "@xom-nho/api";
import { Avatar, AvatarFallback, AvatarImage } from "@xom-nho/ui/components/avatar";
import { cn } from "@xom-nho/ui/lib/utils";
import Link from "next/link";
import type { ReactNode } from "react";
import { userAvatarSrc } from "@/lib/media-url";

/**
 * Một dòng người trong danh sách (bạn bè, lời mời, người đã chặn): ảnh đại diện 48px, tên (liên kết hồ sơ),
 * dòng phụ, nút bên phải. Nút có chữ (`actionsInline` false) dưới 640px xuống dòng dưới tên: hai nút "Chấp nhận",
 * "Từ chối" không vừa một hàng. Nút chỉ có biểu tượng ("…") thì luôn nằm cùng hàng.
 * Dùng trong `<ul>` của tấm kính; chữ phụ nằm trên `glass` trở lên (MASTER 2.4).
 */
export function UserRow({
  user,
  meta,
  actions,
  actionsInline = false,
}: {
  user: UserSummary;
  meta?: ReactNode;
  actions?: ReactNode;
  actionsInline?: boolean;
}) {
  const href = user.username ? `/u/${user.username}` : null;
  const avatar = (
    <Avatar className="size-12 text-base font-semibold">
      <AvatarImage src={userAvatarSrc(user) ?? undefined} alt="" />
      <AvatarFallback>{initials(user.name)}</AvatarFallback>
    </Avatar>
  );

  return (
    <li
      className={cn(
        "grid items-center gap-x-3 gap-y-2 py-3",
        actionsInline
          ? "grid-cols-[auto_minmax(0,1fr)_auto]"
          : "grid-cols-[auto_minmax(0,1fr)] sm:grid-cols-[auto_minmax(0,1fr)_auto]",
      )}
    >
      {/* Ảnh và tên cùng dẫn tới hồ sơ; ảnh bỏ khỏi thứ tự tab để không bấm Tab hai lần cho một người */}
      {href ? (
        <Link href={href} tabIndex={-1} aria-hidden="true" className="rounded-full">
          {avatar}
        </Link>
      ) : (
        avatar
      )}
      <div className="flex min-w-0 flex-col">
        {href ? (
          <Link
            href={href}
            className="truncate rounded-sm font-semibold hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            {user.name}
          </Link>
        ) : (
          <span className="truncate font-semibold">{user.name}</span>
        )}
        {/* Điện thoại: @tên và dòng phụ mỗi thứ một dòng (chung một dòng thì bị cắt mất ngày) */}
        <p className="text-sm text-muted-foreground sm:truncate">
          {user.username && <span className="block truncate sm:inline">@{user.username}</span>}
          {user.username && meta && (
            <span aria-hidden="true" className="max-sm:hidden">
              {" "}
              ·{" "}
            </span>
          )}
          {meta && <span className="block sm:inline">{meta}</span>}
        </p>
      </div>
      {actions && (
        <div className={actionsInline ? "col-start-3" : "col-start-2 sm:col-start-3"}>
          {actions}
        </div>
      )}
    </li>
  );
}
