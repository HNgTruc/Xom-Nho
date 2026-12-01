/**
 * Lượt xem bài (docs/tinh-nang.md mục 2.2: mỗi người, mỗi phiên tính một lần): app nhớ bài đã tính trong lần mở app
 * này; mở lại app là phiên mới. Web dùng sessionStorage cho cùng mục đích.
 */
const viewed = new Set<string>();

/** `true` ở lần đầu gặp bài trong phiên (nên gọi `POST /posts/:id/view`), `false` các lần sau. */
export function firstViewThisSession(postId: string, seen: Set<string> = viewed): boolean {
  if (seen.has(postId)) return false;
  seen.add(postId);
  return true;
}
