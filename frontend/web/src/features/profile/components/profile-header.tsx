import { formatDate, initials, type PublicProfile, ROLE_LABELS } from "@xom-nho/api";
import { Avatar, AvatarFallback, AvatarImage } from "@xom-nho/ui/components/avatar";
import { Skeleton } from "@xom-nho/ui/components/skeleton";
import { MapPin } from "lucide-react";
import Image from "next/image";
import { numberFormat } from "@/lib/format";
import { userAvatarSrc, userCoverSrc } from "@/lib/media-url";
import { COVER_FALLBACK } from "../lib/cover";
import { FriendActions, FriendCount, ProfileRelationshipProvider } from "./profile-relationship";

/**
 * Khung ảnh bìa: cùng tỉ lệ cho ảnh thật, dải màu mặc định và skeleton, để trang không xô khi tải xong.
 * Điện thoại 3:1 (ảnh thấp quá thì không thấy gì), từ 640px 4:1.
 */
const COVER_FRAME = "relative aspect-3/1 sm:aspect-4/1";

/**
 * Đầu trang hồ sơ (docs/tinh-nang.md mục 1.3, MASTER mục 8): ảnh bìa (chưa có thì dải màu), ảnh đại diện, nút quan
 * hệ, tên, vai trò, giới thiệu, nơi ở, ngày tham gia, số bài, số bạn bè. Nút và số bạn bè dùng chung state ở
 * client (`ProfileRelationshipProvider`), phần còn lại vẽ ở server.
 */
export function ProfileHeader({ profile }: { profile: PublicProfile }) {
  const cover = userCoverSrc(profile);

  return (
    <ProfileRelationshipProvider
      initial={{ relationship: profile.relationship, friendCount: profile.friendCount }}
    >
      <header className="glass animate-rise-in overflow-hidden rounded-xl">
        {/* Dải màu nằm dưới ảnh: ảnh đang tải hay lỗi thì vẫn thấy nền */}
        <div className={`${COVER_FRAME} ${COVER_FALLBACK}`}>
          {cover && (
            <Image
              src={cover}
              alt={`Ảnh bìa của ${profile.name}`}
              fill
              unoptimized
              priority
              sizes="(min-width: 860px) 860px, 100vw"
              className="object-cover"
            />
          )}
        </div>

        <div className="flex flex-col gap-4 px-5 pb-5 sm:px-6 sm:pb-6">
          {/*
            Điện thoại: ảnh đại diện, tên, rồi hàng nút (hai nút "Chấp nhận kết bạn", "Từ chối" không vừa cạnh ảnh).
            Từ 640px: nút bên phải ảnh đại diện, đáy nút ngang đáy ảnh (nằm trên tấm kính, không đè lên ảnh bìa).
          */}
          <div className="grid grid-cols-1 gap-x-3 gap-y-4 sm:grid-cols-[auto_minmax(0,1fr)]">
            <Avatar className="-mt-12 size-24 border-4 border-card text-2xl font-semibold shadow-glass sm:-mt-14 sm:size-28">
              <AvatarImage src={userAvatarSrc(profile) ?? undefined} alt="" />
              <AvatarFallback className="text-3xl">{initials(profile.name)}</AvatarFallback>
            </Avatar>

            <div className="flex flex-col gap-1 sm:col-span-2 sm:row-start-2">
              <h1 className="text-2xl font-bold md:text-3xl">{profile.name}</h1>
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                {profile.username && <span>@{profile.username}</span>}
                <span className="inline-flex h-6 items-center rounded-full bg-accent px-2.5 font-medium text-accent-foreground">
                  {ROLE_LABELS[profile.role]}
                </span>
              </p>
            </div>

            <div className="sm:col-start-2 sm:row-start-1 sm:self-end sm:justify-self-end">
              <FriendActions userId={profile.id} name={profile.name} />
            </div>
          </div>

          {profile.bio && <p className="text-base whitespace-pre-line">{profile.bio}</p>}

          <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted-foreground">
            {profile.location && (
              <div className="flex min-w-0 items-center gap-1">
                <dt>
                  <MapPin aria-hidden="true" className="size-4" />
                  <span className="sr-only">Nơi ở</span>
                </dt>
                <dd className="min-w-0 font-medium break-words text-foreground">
                  {profile.location}
                </dd>
              </div>
            )}
            <div className="flex gap-1">
              <dt>Tham gia</dt>
              <dd className="font-medium text-foreground">
                <time dateTime={profile.createdAt}>{formatDate(profile.createdAt)}</time>
              </dd>
            </div>
            <div className="flex gap-1">
              <dd className="font-medium text-foreground tabular-nums">
                {numberFormat.format(profile.postCount)}
              </dd>
              <dt>bài viết</dt>
            </div>
            <div className="flex gap-1">
              <dd className="font-medium text-foreground tabular-nums">
                <FriendCount />
              </dd>
              <dt>bạn bè</dt>
            </div>
          </dl>
        </div>
      </header>
    </ProfileRelationshipProvider>
  );
}

export function ProfileHeaderSkeleton() {
  return (
    <div aria-hidden="true" className="glass overflow-hidden rounded-xl">
      <Skeleton className={`${COVER_FRAME} rounded-none`} />
      <div className="flex flex-col gap-3 px-5 pb-5 sm:px-6">
        <Skeleton className="-mt-12 size-24 rounded-full border-4 border-card sm:size-28" />
        <Skeleton className="h-8 w-56 max-w-full" />
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-5 w-72 max-w-full" />
      </div>
    </div>
  );
}
