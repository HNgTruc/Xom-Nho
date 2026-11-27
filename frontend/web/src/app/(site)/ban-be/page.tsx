import { FRIEND_MESSAGES } from "@xom-nho/api";
import type { Metadata } from "next";
import { Suspense } from "react";
import { ErrorBoundary } from "@/components/common/error-state";
import { FriendsView, FriendsViewSkeleton } from "@/features/friends";
import { FeedLayout } from "@/features/posts";

export const metadata: Metadata = {
  title: FRIEND_MESSAGES.PAGE_TITLE,
  robots: { index: false, follow: false },
};

export default function FriendsPage({ searchParams }: PageProps<"/ban-be">) {
  return (
    <FeedLayout>
      <ErrorBoundary message={FRIEND_MESSAGES.LOAD_ERROR}>
        <Suspense fallback={<FriendsViewSkeleton />}>
          <FriendsView searchParams={searchParams} />
        </Suspense>
      </ErrorBoundary>
    </FeedLayout>
  );
}
