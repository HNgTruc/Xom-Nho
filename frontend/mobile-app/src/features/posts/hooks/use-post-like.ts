import {
  likeErrorText,
  type PostLikeState,
  sameLikeState,
  toggledDislike,
  toggledLike,
} from "@xom-nho/api";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";

/**
 * Thích, Không thích một bài (docs/tinh-nang.md mục 2.6, ADR 0009), cùng cách làm với web
 * (`features/posts/components/post-engagement.tsx`):
 * - Đổi ngay khi bấm (cập nhật lạc quan), gửi `PUT`/`DELETE` theo trạng thái muốn có.
 * - Các lượt bấm gửi lần lượt đúng thứ tự bấm (gửi song song thì server có thể lưu nhầm thứ tự); chỉ kết quả của
 *   lần bấm cuối được hiện.
 * - Lỗi: trả về trạng thái server xác nhận gần nhất, `error` là câu báo (tự ẩn sau 5 giây).
 * - Feed tải lại (kéo để làm mới) mang số mới thì lấy số mới.
 */
export function usePostLike(postId: string, initial: PostLikeState) {
  const [state, setState] = useState(initial);
  const [server, setServer] = useState(initial);
  if (!sameLikeState(server, initial)) {
    setServer(initial);
    setState(initial);
  }
  const confirmed = useRef(initial);
  const latest = useRef(0);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    confirmed.current = server;
  }, [server]);

  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => setError(null), 5000);
    return () => clearTimeout(timer);
  }, [error]);

  async function toggle(kind: "like" | "dislike") {
    const next = kind === "like" ? toggledLike(state) : toggledDislike(state);
    setState(next);
    setError(null);
    const request = ++latest.current;
    const send = () =>
      kind === "like"
        ? next.liked
          ? api.posts.like(postId)
          : api.posts.unlike(postId)
        : next.disliked
          ? api.posts.dislike(postId)
          : api.posts.undislike(postId);
    const sent = queue.current.then(send);
    queue.current = sent.catch(() => undefined);
    try {
      const { data } = await sent;
      confirmed.current = data;
      if (request === latest.current) setState(data);
    } catch (caught) {
      if (request !== latest.current) return;
      setState(confirmed.current);
      setError(likeErrorText(caught, kind));
    }
  }

  return { state, error, toggle };
}
