import { CHAT_MESSAGES, FRIEND_MESSAGES, SETTINGS_MESSAGES } from "@xom-nho/api";
import { Skeleton } from "@xom-nho/ui/components/skeleton";
import { requireUser } from "@/features/auth";
import { userAvatarSrc, userCoverSrc } from "@/lib/media-url";
import { requestTime } from "@/lib/request-time";
import { getBlocked } from "../api/get-blocked";
import { AvatarSettings } from "./avatar-settings";
import { ChangePasswordForm } from "./change-password-form";
import { BlockedList } from "./blocked-list";
import { CoverSettings } from "./cover-settings";
import { MessageSettingsForm } from "./message-settings-form";
import { ProfileSettingsForm } from "./profile-settings-form";

/**
 * Trang `/cai-dat` (docs/tinh-nang.md mục 1.4). Kiểm tra phiên ở server: chưa đăng nhập thì sang trang đăng nhập
 * rồi quay lại đây. Quyền thật vẫn do backend quyết (`PATCH /me`, `PUT /me/avatar`, `PUT /me/cover` cần phiên). Mục Tin nhắn: ai được nhắn thẳng, Đã xem (giai đoạn 4c).
 * Đọc cookie nên nằm trong `<Suspense>`. Phần Đã chặn lỗi thì chỉ phần đó báo lỗi.
 */
export async function SettingsView() {
  const me = await requireUser("/cai-dat");
  const [blocked, now] = await Promise.all([getBlocked(), requestTime()]);

  return (
    <div className="flex flex-col gap-4">
      <section
        aria-labelledby="settings-avatar"
        className="glass-strong flex flex-col gap-5 rounded-xl p-5 sm:p-8"
      >
        <h2 id="settings-avatar" className="text-xl font-semibold">
          Ảnh đại diện
        </h2>
        <AvatarSettings name={me.name} initialSrc={userAvatarSrc(me)} />
      </section>

      <section
        aria-labelledby="settings-cover"
        className="glass-strong flex flex-col gap-5 rounded-xl p-5 sm:p-8"
      >
        <h2 id="settings-cover" className="text-xl font-semibold">
          Ảnh bìa
        </h2>
        <CoverSettings initialSrc={userCoverSrc(me)} />
      </section>

      <section
        aria-labelledby="settings-profile"
        className="glass-strong flex flex-col gap-6 rounded-xl p-5 sm:p-8"
      >
        <div className="flex flex-col gap-1">
          <h2 id="settings-profile" className="text-xl font-semibold">
            Thông tin hồ sơ
          </h2>
          <p className="text-sm text-muted-foreground">
            Hàng xóm sẽ thấy tên, giới thiệu và nơi ở này trên hồ sơ của bạn.
          </p>
        </div>
        <ProfileSettingsForm
          initial={{ name: me.name, bio: me.bio ?? "", location: me.location ?? "" }}
        />
      </section>

      <section
        aria-labelledby="settings-password"
        className="glass-strong flex flex-col gap-6 rounded-xl p-5 sm:p-8"
      >
        <h2 id="settings-password" className="text-xl font-semibold">
          Mật khẩu
        </h2>
        {me.hasPassword ? (
          <ChangePasswordForm email={me.email} />
        ) : (
          <p className="text-base text-muted-foreground">{SETTINGS_MESSAGES.PASSWORD_NONE}</p>
        )}
      </section>

      <section
        aria-labelledby="settings-messages"
        className="glass-strong flex flex-col gap-6 rounded-xl p-5 sm:p-8"
      >
        <h2 id="settings-messages" className="text-xl font-semibold">
          {CHAT_MESSAGES.SETTINGS_TITLE}
        </h2>
        <MessageSettingsForm
          initial={{ messagePolicy: me.messagePolicy, readReceipts: me.readReceipts }}
        />
      </section>

      <section
        aria-labelledby="settings-blocked"
        className="glass-strong flex flex-col gap-4 rounded-xl p-5 sm:p-8"
      >
        <div className="flex flex-col gap-1">
          <h2 id="settings-blocked" className="text-xl font-semibold">
            Đã chặn
          </h2>
          <p className="text-sm text-muted-foreground">{FRIEND_MESSAGES.BLOCKED_HINT}</p>
        </div>
        {blocked ? (
          <BlockedList initial={blocked.data} total={blocked.meta.total} now={now.toISOString()} />
        ) : (
          <p role="alert" className="text-base text-destructive">
            {FRIEND_MESSAGES.LOAD_ERROR}
          </p>
        )}
      </section>
    </div>
  );
}

export function SettingsViewSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-4">
      <div className="glass-strong flex flex-col gap-5 rounded-xl p-5 sm:p-8">
        <Skeleton className="h-7 w-40" />
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-6">
          <Skeleton className="size-24 rounded-full" />
          <div className="flex flex-col gap-3">
            <Skeleton className="h-10 w-36 rounded-full" />
            <Skeleton className="h-5 w-72 max-w-full" />
          </div>
        </div>
      </div>
      <div className="glass-strong flex flex-col gap-5 rounded-xl p-5 sm:p-8">
        <Skeleton className="h-7 w-28" />
        <Skeleton className="aspect-4/1 w-full rounded-lg" />
        <Skeleton className="h-10 w-36 rounded-full" />
        <Skeleton className="h-5 w-80 max-w-full" />
      </div>
      <div className="glass-strong flex flex-col gap-4 rounded-xl p-5 sm:p-8">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-5 w-80 max-w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-36 rounded-full" />
      </div>
    </div>
  );
}
