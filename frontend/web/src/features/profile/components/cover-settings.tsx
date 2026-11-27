"use client";

import { FILE_MESSAGES, SETTINGS_MESSAGES } from "@xom-nho/api";
import { cn } from "@xom-nho/ui/lib/utils";
import Image from "next/image";
import { browserApi } from "@/lib/browser-api";
import { userCoverSrc } from "@/lib/media-url";
import { COVER_FALLBACK } from "../lib/cover";
import { ProfileImageSetting } from "./profile-image-setting";

const MESSAGES = {
  notImage: FILE_MESSAGES.COVER_NOT_IMAGE,
  saved: SETTINGS_MESSAGES.COVER_SAVED,
  removed: SETTINGS_MESSAGES.COVER_REMOVED,
  hint: SETTINGS_MESSAGES.COVER_HINT,
  removeTitle: SETTINGS_MESSAGES.COVER_REMOVE_TITLE,
  removeDescription: SETTINGS_MESSAGES.COVER_REMOVE_DESCRIPTION,
};

/**
 * Ảnh bìa ở `/cai-dat` (docs/tinh-nang.md mục 1.4): `PUT /me/cover` tải lên, `DELETE /me/cover` xóa (backend xóa
 * file cũ). Khung xem trước cùng tỉ lệ 4:1 với ảnh bìa trên hồ sơ từ 640px, để thấy ảnh sẽ bị cắt thế nào.
 */
export function CoverSettings({ initialSrc }: { initialSrc: string | null }) {
  return (
    <ProfileImageSetting
      initialSrc={initialSrc}
      upload={async (file) => userCoverSrc((await browserApi.me.uploadCover(file, file.name)).data)}
      remove={() => browserApi.me.removeCover()}
      messages={MESSAGES}
      layout="stack"
      preview={(src) => (
        <div
          className={cn(
            "relative aspect-4/1 w-full overflow-hidden rounded-lg border border-border",
            COVER_FALLBACK,
          )}
        >
          {src && (
            <Image
              key={src}
              src={src}
              alt="Ảnh bìa hiện tại"
              fill
              unoptimized
              sizes="(min-width: 760px) 700px, 100vw"
              className="object-cover"
            />
          )}
        </div>
      )}
    />
  );
}
