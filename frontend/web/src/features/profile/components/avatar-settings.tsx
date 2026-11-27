"use client";

import { FILE_MESSAGES, initials, SETTINGS_MESSAGES } from "@xom-nho/api";
import { Avatar, AvatarFallback, AvatarImage } from "@xom-nho/ui/components/avatar";
import { browserApi } from "@/lib/browser-api";
import { userAvatarSrc } from "@/lib/media-url";
import { ProfileImageSetting } from "./profile-image-setting";

const MESSAGES = {
  notImage: FILE_MESSAGES.AVATAR_NOT_IMAGE,
  saved: SETTINGS_MESSAGES.AVATAR_SAVED,
  removed: SETTINGS_MESSAGES.AVATAR_REMOVED,
  hint: SETTINGS_MESSAGES.AVATAR_HINT,
  removeTitle: SETTINGS_MESSAGES.AVATAR_REMOVE_TITLE,
  removeDescription: SETTINGS_MESSAGES.AVATAR_REMOVE_DESCRIPTION,
};

/**
 * Ảnh đại diện ở `/cai-dat` (docs/tinh-nang.md mục 1.4): tải lên bằng `PUT /me/avatar`. Xóa thì gửi
 * `PATCH /me { image: null }`, backend bỏ cả ảnh tự tải lên lẫn link Google/GitHub, chỗ ảnh hiện chữ cái đầu.
 */
export function AvatarSettings({ name, initialSrc }: { name: string; initialSrc: string | null }) {
  return (
    <ProfileImageSetting
      initialSrc={initialSrc}
      upload={async (file) =>
        userAvatarSrc((await browserApi.me.uploadAvatar(file, file.name)).data)
      }
      remove={() => browserApi.me.update({ image: null })}
      messages={MESSAGES}
      layout="row"
      preview={(src) => (
        <Avatar className="size-24 text-2xl font-semibold">
          {/* key: đổi ảnh thì Radix tải ảnh mới, không giữ trạng thái lỗi của ảnh cũ */}
          <AvatarImage key={src ?? "none"} src={src ?? undefined} alt="" />
          <AvatarFallback className="text-3xl">{initials(name)}</AvatarFallback>
        </Avatar>
      )}
    />
  );
}
