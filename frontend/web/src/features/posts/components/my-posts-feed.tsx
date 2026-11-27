import { FEED_MESSAGES, listMyPostsQuerySchema, POST_STATUSES } from "@xom-nho/api";
import { Button } from "@xom-nho/ui/components/button";
import { cn } from "@xom-nho/ui/lib/utils";
import Link from "next/link";
import type { CSSProperties } from "react";
import { EmptyState } from "@/components/common/empty-state";
import { Pagination } from "@/components/common/pagination";
import { getCurrentUser } from "@/features/auth";
import { requestTime } from "@/lib/request-time";
import { parseSearchParams, type RawSearchParams } from "@/lib/search-params";
import { getCategories } from "../api/get-category";
import { getMyPosts } from "../api/get-my-posts";
import { type MyPostsTab, myPostsHref } from "../lib/my-posts-href";
import { PostCard } from "./post-card";

const TABS: { tab: MyPostsTab; label: string }[] = [
  { tab: "all", label: FEED_MESSAGES.MY_POSTS_ALL },
  { tab: "hidden", label: FEED_MESSAGES.MY_POSTS_HIDDEN },
];

/** Tab Tất cả / Đang ẩn: thanh `glass-button` như tab sắp xếp của feed (MASTER mục 8). */
function MyPostsTabs({ current, basePath }: { current: MyPostsTab; basePath: string }) {
  return (
    <nav aria-label="Lọc bài của bạn" className="animate-rise-in [--stagger:1]">
      <ul className="glass-button inline-flex gap-1 rounded-full p-1">
        {TABS.map(({ tab, label }) => {
          const active = tab === current;
          return (
            <li key={tab}>
              <Link
                href={myPostsHref(basePath, tab)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex h-11 items-center rounded-full px-4 text-base font-medium transition-colors duration-120 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none sm:h-10",
                  active ? "glass-primary" : "text-foreground hover:bg-glass-button-hover",
                )}
              >
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/**
 * Bài của tôi trên hồ sơ của chính mình (docs/tinh-nang.md mục 1.3, lộ trình 4b): mọi trạng thái, mới tạo trước,
 * nên thấy cả bài bị trưởng xóm ẩn kèm lý do (thẻ có hộp trạng thái). Tab Đang ẩn lọc `?status=ARCHIVED`.
 * Không có tab sắp xếp như feed: danh sách theo lúc tạo vì bài chưa đăng không có giờ đăng.
 * Đọc `searchParams` nên phải nằm trong `<Suspense>`.
 */
export async function MyPostsFeed({
  searchParams,
  basePath,
}: {
  searchParams: Promise<RawSearchParams>;
  basePath: string;
}) {
  const query = parseSearchParams(listMyPostsQuerySchema, await searchParams);
  // Chỉ có hai tab: trạng thái khác trên URL thì coi như tab Tất cả
  const tab: MyPostsTab = query.status === POST_STATUSES.ARCHIVED ? "hidden" : "all";
  const [{ data: posts, meta }, now, viewer, categories] = await Promise.all([
    getMyPosts({ ...query, status: tab === "hidden" ? POST_STATUSES.ARCHIVED : undefined }),
    requestTime(),
    getCurrentUser(),
    getCategories().catch(() => []),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <MyPostsTabs current={tab} basePath={basePath} />

      {posts.length === 0 ? (
        meta.total === 0 ? (
          <EmptyState
            message={
              tab === "hidden" ? FEED_MESSAGES.MY_HIDDEN_EMPTY : FEED_MESSAGES.MY_PROFILE_EMPTY
            }
          />
        ) : (
          <EmptyState
            message={FEED_MESSAGES.PAGE_EMPTY}
            action={
              <Button asChild variant="outline">
                <Link href={myPostsHref(basePath, tab)}>Về trang đầu</Link>
              </Button>
            }
          />
        )
      ) : (
        <ol className="flex flex-col gap-4">
          {posts.map(({ status, rejectReason, createdAt, ...post }, index) => (
            <li
              key={post.id}
              className="animate-rise-in"
              style={{ "--stagger": index + 2 } as CSSProperties}
            >
              <PostCard
                post={post}
                now={now}
                viewerId={viewer?.id}
                categories={categories}
                moderation={{ status, rejectReason, createdAt }}
              />
            </li>
          ))}
        </ol>
      )}

      {posts.length > 0 && (
        <Pagination
          page={meta.page}
          totalPages={meta.totalPages}
          hrefFor={(target) => myPostsHref(basePath, tab, target)}
        />
      )}
    </div>
  );
}
