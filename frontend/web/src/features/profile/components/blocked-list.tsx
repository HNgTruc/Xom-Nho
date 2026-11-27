"use client";

import { type BlockedItem, FRIEND_MESSAGES, formatDate, LIMITS } from "@xom-nho/api";
import { Button } from "@xom-nho/ui/components/button";
import { useState } from "react";
import { FriendRowActions } from "@/components/common/friend-row-actions";
import { UserRow } from "@/components/common/user-row";
import { browserApi } from "@/lib/browser-api";
import { friendErrorText } from "@/lib/friend-actions";

const PAGE_SIZE = LIMITS.FRIENDS_PAGE_SIZE;

/**
 * Phần Đã chặn ở `/cai-dat` (docs/tinh-nang.md mục 1.5): người mình đã chặn, mới trước, mỗi dòng có Bỏ chặn.
 * Trang đầu lấy ở server; còn nữa thì "Xem thêm" tải tiếp (danh sách thường ngắn, không đáng phân trang bằng URL
 * giữa trang cài đặt). Bỏ chặn xong dòng vẫn ở đó, nút thay bằng "Đã bỏ chặn.".
 *
 * Bỏ chặn làm danh sách trên server ngắn đi, các trang sau dịch lên: tải tiếp từ trang chứa vị trí
 * `số đã tải - số đã bỏ chặn` rồi bỏ người đã có, để không sót ai ở chỗ nối hai trang.
 */
export function BlockedList({
  initial,
  total,
  now,
}: {
  initial: BlockedItem[];
  total: number;
  /** Mốc thời gian của request (ISO) để bỏ năm khi cùng năm, như danh sách bạn bè; server và trình duyệt ra cùng chữ */
  now: string;
}) {
  const [items, setItems] = useState(initial);
  const [serverTotal, setServerTotal] = useState(total);
  const [unblocked, setUnblocked] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Số người đã tải mà server vẫn còn giữ trong danh sách chặn
  const stillBlocked = items.length - unblocked;

  async function loadMore() {
    setLoading(true);
    setError(null);
    try {
      const page = Math.floor(stillBlocked / PAGE_SIZE) + 1;
      const next = await browserApi.blocks.list({ page, pageSize: PAGE_SIZE });
      setItems((current) => {
        const seen = new Set(current.map((item) => item.user.id));
        return [...current, ...next.data.filter((item) => !seen.has(item.user.id))];
      });
      setServerTotal(next.meta.total);
    } catch (caught) {
      setError(friendErrorText(caught));
    } finally {
      setLoading(false);
    }
  }

  if (items.length === 0) {
    return <p className="text-base text-muted-foreground">{FRIEND_MESSAGES.BLOCKED_EMPTY}</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      <ul className="divide-y divide-border">
        {items.map(({ user, blockedAt }) => (
          <UserRow
            key={user.id}
            user={user}
            meta={<time dateTime={blockedAt}>{formatDate(blockedAt, new Date(now))}</time>}
            actions={
              <FriendRowActions
                kind="blocked"
                userId={user.id}
                name={user.name}
                onDone={() => setUnblocked((count) => count + 1)}
              />
            }
          />
        ))}
      </ul>
      {error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
      {stillBlocked < serverTotal && (
        <Button
          type="button"
          variant="outline"
          className="self-start"
          loading={loading}
          onClick={() => void loadMore()}
        >
          {FRIEND_MESSAGES.LOAD_MORE}
        </Button>
      )}
    </div>
  );
}
