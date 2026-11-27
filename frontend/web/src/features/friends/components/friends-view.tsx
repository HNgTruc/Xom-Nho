import { FRIEND_MESSAGES, formatDate, formatRelativeTime, friendSinceLabel } from "@xom-nho/api";
import { Button } from "@xom-nho/ui/components/button";
import { Skeleton } from "@xom-nho/ui/components/skeleton";
import { cn } from "@xom-nho/ui/lib/utils";
import Link from "next/link";
import { EmptyState } from "@/components/common/empty-state";
import { type FriendRowKind, FriendRowActions } from "@/components/common/friend-row-actions";
import { Pagination } from "@/components/common/pagination";
import { UserRow } from "@/components/common/user-row";
import { requireUser } from "@/features/auth";
import { numberFormat } from "@/lib/format";
import { requestTime } from "@/lib/request-time";
import { parseSearchParams, type RawSearchParams } from "@/lib/search-params";
import { getFriendsPage } from "../api/get-friends-page";
import {
  FRIENDS_TAB_EMPTY,
  FRIENDS_TAB_LABELS,
  FRIENDS_TABS,
  type FriendsTab,
  friendsHref,
  friendsPageSchema,
} from "../lib/friends-tab";

const ROW_KIND: Record<FriendsTab, FriendRowKind> = {
  "ban-be": "friend",
  "loi-moi": "incoming",
  "da-gui": "outgoing",
};

/**
 * Tab Bạn bè / Lời mời / Đã gửi kèm số người, bằng liên kết. Thanh `glass-button` dạng viên thuốc như tab sắp xếp
 * (MASTER mục 8), tab đang mở là viên `glass-primary`. Số là chữ chính (không dùng chữ phụ trên `glass-button`).
 */
function FriendsTabs({
  current,
  counts,
}: {
  current: FriendsTab;
  counts: Record<FriendsTab, number>;
}) {
  return (
    <nav aria-label="Danh sách bạn bè" className="min-w-0 animate-rise-in [--stagger:1]">
      <ul className="glass-button flex max-w-full gap-1 overflow-x-auto rounded-full p-1 [scrollbar-width:none] sm:inline-flex">
        {FRIENDS_TABS.map((tab) => {
          const active = tab === current;
          return (
            <li key={tab} className="flex-1 sm:flex-none">
              <Link
                href={friendsHref(tab)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex h-11 w-full items-center justify-center gap-2 rounded-full px-4 text-base font-medium whitespace-nowrap transition-colors duration-120 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none sm:h-10",
                  active ? "glass-primary" : "text-foreground hover:bg-glass-button-hover",
                )}
              >
                {FRIENDS_TAB_LABELS[tab]}
                <span className="tabular-nums">{numberFormat.format(counts[tab])}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/**
 * Trang `/ban-be` (docs/tinh-nang.md mục 1.5): bạn bè, lời mời nhận được, lời mời đã gửi; mỗi tab 20 người một
 * trang, phân trang bằng liên kết. Chỉ cho thành viên (ADR 0007). Đọc `searchParams` nên nằm trong `<Suspense>`.
 */
export async function FriendsView({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const { tab, page } = parseSearchParams(friendsPageSchema, await searchParams);
  await requireUser(friendsHref(tab, page));
  const [{ items, meta, counts }, now] = await Promise.all([
    getFriendsPage(tab, page),
    requestTime(),
  ]);

  return (
    <>
      <FriendsHeader />
      <FriendsTabs current={tab} counts={counts} />

      {items.length === 0 ? (
        meta.total === 0 ? (
          <EmptyState message={FRIENDS_TAB_EMPTY[tab]} />
        ) : (
          <EmptyState
            message={FRIEND_MESSAGES.PAGE_EMPTY}
            action={
              <Button asChild variant="outline">
                <Link href={friendsHref(tab)}>Về trang đầu</Link>
              </Button>
            }
          />
        )
      ) : (
        <section
          aria-label={FRIENDS_TAB_LABELS[tab]}
          className="glass animate-rise-in rounded-xl px-4 [--stagger:2] sm:px-5"
        >
          <ul className="divide-y divide-border">
            {items.map(({ user, at }) => (
              <UserRow
                key={user.id}
                user={user}
                meta={
                  <time dateTime={at}>
                    {tab === "ban-be"
                      ? friendSinceLabel(formatDate(at, now))
                      : formatRelativeTime(at, now)}
                  </time>
                }
                actionsInline={tab === "ban-be"}
                actions={
                  <FriendRowActions kind={ROW_KIND[tab]} userId={user.id} name={user.name} />
                }
              />
            ))}
          </ul>
        </section>
      )}

      {items.length > 0 && (
        <Pagination
          page={meta.page}
          totalPages={meta.totalPages}
          hrefFor={(target) => friendsHref(tab, target)}
        />
      )}
    </>
  );
}

function FriendsHeader() {
  return (
    <header className="glass animate-rise-in rounded-xl p-5 sm:p-6">
      <h1 className="text-2xl font-bold md:text-3xl">{FRIEND_MESSAGES.PAGE_TITLE}</h1>
      <p className="mt-1 text-base text-muted-foreground">{FRIEND_MESSAGES.PAGE_DESCRIPTION}</p>
    </header>
  );
}

export function FriendsViewSkeleton() {
  return (
    <>
      <FriendsHeader />
      <Skeleton className="h-12 w-full rounded-full sm:w-96" />
      <div aria-hidden="true" className="glass flex flex-col rounded-xl px-4 sm:px-5">
        {[0, 1, 2].map((key) => (
          <div key={key} className="flex items-center gap-3 py-3">
            <Skeleton className="size-12 rounded-full" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-5 w-40 max-w-full" />
              <Skeleton className="h-4 w-56 max-w-full" />
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
