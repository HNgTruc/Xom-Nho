"use client";

import { useEffect } from "react";
import { titleWithCount } from "../lib/title-count";

/**
 * Thêm số chưa đọc vào đầu tiêu đề tab ("(2) Tin nhắn | Xóm Nhỏ"), chốt 2026-11-30. Next đổi `<title>` mỗi lần
 * chuyển trang, nên theo dõi thẻ `<title>` và gắn lại số khi nó đổi.
 */
export function useDocumentTitleCount(count: number): void {
  useEffect(() => {
    const apply = () => {
      const next = titleWithCount(document.title, count);
      if (next !== document.title) document.title = next;
    };
    apply();

    const observer = new MutationObserver(apply);
    observer.observe(document.head, { subtree: true, childList: true, characterData: true });
    return () => {
      observer.disconnect();
      document.title = titleWithCount(document.title, 0);
    };
  }, [count]);
}
