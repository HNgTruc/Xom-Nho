import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  FRIENDS_QUERY_KEY,
  FRIENDS_TABS,
  type FriendsTab,
  invalidateFriendLists,
} from "./invalidate-friend-lists";

let cleanup: (() => void)[] = [];

afterEach(() => {
  for (const off of cleanup) off();
  cleanup = [];
});

/** Ba danh sách đang mở trên màn (mỗi danh sách một observer), đếm số lần tải của từng danh sách. */
async function setup() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const fetches: Record<FriendsTab, ReturnType<typeof vi.fn<() => void>>> = {
    friends: vi.fn<() => void>(),
    incoming: vi.fn<() => void>(),
    outgoing: vi.fn<() => void>(),
  };
  for (const tab of FRIENDS_TABS) {
    const observer = new QueryObserver(queryClient, {
      queryKey: [...FRIENDS_QUERY_KEY, tab],
      queryFn: async () => {
        fetches[tab]();
        return [];
      },
    });
    cleanup.push(observer.subscribe(() => {}));
  }
  // Chờ lần tải đầu xong rồi mới đếm
  await vi.waitFor(() => {
    for (const tab of FRIENDS_TABS) expect(fetches[tab]).toHaveBeenCalledTimes(1);
  });
  for (const tab of FRIENDS_TABS) fetches[tab].mockClear();
  return { queryClient, fetches };
}

const stateOf = (queryClient: QueryClient, tab: FriendsTab) =>
  queryClient.getQueryState([...FRIENDS_QUERY_KEY, tab]);

describe("invalidateFriendLists", () => {
  it("không giữ danh sách nào: cả ba tải lại", async () => {
    const { queryClient, fetches } = await setup();
    await invalidateFriendLists(queryClient);
    for (const tab of FRIENDS_TABS) expect(fetches[tab]).toHaveBeenCalledTimes(1);
  });

  it("giữ tab đang xem: tab đó chỉ bị đánh dấu cũ, không tải lại; hai tab kia tải lại", async () => {
    const { queryClient, fetches } = await setup();
    await invalidateFriendLists(queryClient, "incoming");

    expect(fetches.incoming).not.toHaveBeenCalled();
    expect(stateOf(queryClient, "incoming")?.isInvalidated).toBe(true);
    expect(fetches.friends).toHaveBeenCalledTimes(1);
    expect(fetches.outgoing).toHaveBeenCalledTimes(1);
  });
});
