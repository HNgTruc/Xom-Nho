import { FEED_MESSAGES, RELATIONSHIP_STATUSES } from "@xom-nho/api";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ErrorBoundary } from "@/components/common/error-state";
import { requireUser } from "@/features/auth";
import {
  HomeComposer,
  HomeComposerSkeleton,
  MyPostsFeed,
  PostFeed,
  PostListSkeleton,
} from "@/features/posts";
import type { RawSearchParams } from "@/lib/search-params";
import { getProfile } from "../api/get-profile";
import { ProfileHeader, ProfileHeaderSkeleton } from "./profile-header";

/**
 * Trang `/u/<username>` (docs/tinh-nang.md mục 1.3): đầu trang hồ sơ, ô viết bài (hồ sơ của mình), rồi các bài đã
 * đăng của người này; hồ sơ của mình thì là bài của tôi (mọi trạng thái, `GET /me/posts`). Chỉ cho thành viên
 * (ADR 0007). Đọc `params` nên phải nằm trong `<Suspense>`. Không có người này thì 404. Hồ sơ gửi cookie người xem nên `relationship` cho biết có phải hồ sơ của mình không.
 */
export async function ProfileView({
  params,
  searchParams,
}: {
  params: Promise<{ username: string }>;
  searchParams: Promise<RawSearchParams>;
}) {
  const { username } = await params;
  const path = `/u/${username}`;
  await requireUser(path);
  const profile = await getProfile(username);
  if (!profile?.username) notFound();
  const isMe = profile.relationship.status === RELATIONSHIP_STATUSES.SELF;

  return (
    <>
      <ProfileHeader profile={profile} />
      {isMe && (
        <Suspense fallback={<HomeComposerSkeleton />}>
          <HomeComposer next={path} />
        </Suspense>
      )}
      <h2 className="sr-only">Bài viết của {profile.name}</h2>
      <ErrorBoundary message={FEED_MESSAGES.LOAD_ERROR}>
        <Suspense fallback={<PostListSkeleton />}>
          {/* Hồ sơ của mình: bài của tôi, mọi trạng thái (thấy cả bài bị ẩn kèm lý do) */}
          {isMe ? (
            <MyPostsFeed searchParams={searchParams} basePath={`/u/${profile.username}`} />
          ) : (
            <PostFeed
              searchParams={searchParams}
              filter={{ author: profile.username }}
              basePath={`/u/${profile.username}`}
              emptyMessage={FEED_MESSAGES.PROFILE_EMPTY}
            />
          )}
        </Suspense>
      </ErrorBoundary>
    </>
  );
}

export function ProfileViewSkeleton() {
  return (
    <>
      <ProfileHeaderSkeleton />
      <PostListSkeleton />
    </>
  );
}
