import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addComment,
  type CommentItem,
  type CommentThread,
  removeComment,
  replaceComment,
} from "@xom-nho/api";
import { useCallback } from "react";
import { FEED_QUERY_KEY } from "@/features/posts/api/use-feed";
import { api } from "@/lib/api";

export const commentsQueryKey = (postId: string) => ["comments", postId] as const;

/**
 * Bình luận của một bài (docs/tinh-nang.md mục 3): các nhánh, cũ trước mới sau. Gửi, sửa, xóa xong thì sửa ngay
 * danh sách đang có bằng `addComment`/`replaceComment`/`removeComment` (dùng chung với web), không tải lại cả trang;
 * feed được đánh dấu cũ để số bình luận trên thẻ bài đúng khi quay lại.
 */
export function useComments(postId: string | undefined) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: commentsQueryKey(postId ?? ""),
    enabled: Boolean(postId),
    queryFn: async ({ signal }) => (await api.comments.list(postId!, signal)).data,
  });

  const update = useCallback(
    (change: (threads: CommentThread[]) => CommentThread[]) => {
      if (!postId) return;
      queryClient.setQueryData<CommentThread[]>(commentsQueryKey(postId), (current) =>
        change(current ?? []),
      );
      void queryClient.invalidateQueries({ queryKey: FEED_QUERY_KEY, refetchType: "none" });
    },
    [postId, queryClient],
  );

  const create = useCallback(
    async (content: string, parentId?: string): Promise<CommentItem> => {
      const { data } = await api.comments.create(postId!, { content, parentId });
      update((threads) => addComment(threads, data));
      return data;
    },
    [postId, update],
  );

  const edit = useCallback(
    async (id: string, content: string): Promise<CommentItem> => {
      const { data } = await api.comments.update(id, { content });
      update((threads) => replaceComment(threads, data));
      return data;
    },
    [update],
  );

  const remove = useCallback(
    async (id: string): Promise<void> => {
      await api.comments.remove(id);
      update((threads) => removeComment(threads, id));
    },
    [update],
  );

  return { ...query, threads: query.data ?? [], create, edit, remove };
}
