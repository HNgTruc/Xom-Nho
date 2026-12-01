import {
  COMMENT_MESSAGES,
  type CommentItem,
  type CommentThread,
  countComments,
} from "@xom-nho/api";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { AppButton } from "@/components/app-button";
import { font, space, text } from "@/theme";
import { useTheme } from "@/theme/use-theme";
import { CommentRow } from "./comment-row";

/**
 * Khối bình luận trong trang bài (docs/tinh-nang.md mục 3): tiêu đề "Bình luận" kèm số, các nhánh cũ trước mới
 * sau, trả lời thụt vào 24 với đường dọc 2 bên trái (MASTER mục 7), không lồng sâu hơn. Ô viết bình luận dính đáy
 * màn hình (`CommentComposer`), không nằm ở đây.
 */
export function CommentSection({
  threads,
  isPending,
  isError,
  onRetry,
  viewerId,
  now,
  canReply,
  onReply,
  onEdit,
  onDelete,
}: {
  threads: CommentThread[];
  isPending: boolean;
  isError: boolean;
  onRetry: () => void;
  viewerId?: string;
  now: Date;
  canReply: boolean;
  /** Trả lời `target`; `rootId` là bình luận gốc của nhánh (mọi trả lời nằm chung một nhánh) */
  onReply: (target: CommentItem, rootId: string) => void;
  onEdit: (id: string, content: string) => Promise<unknown>;
  onDelete: (id: string) => Promise<unknown>;
}) {
  const { colors } = useTheme();
  const total = countComments(threads);

  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={[text.xl, font.bold, { color: colors.foreground }]}>
        {COMMENT_MESSAGES.HEADING}
        {total > 0 ? ` (${total.toLocaleString("vi-VN")})` : ""}
      </Text>

      {isPending ? (
        <ActivityIndicator color={colors.primary} accessibilityLabel="Đang tải bình luận" />
      ) : isError ? (
        <View style={styles.error}>
          <Text accessibilityRole="alert" style={[text.base, { color: colors.foreground }]}>
            {COMMENT_MESSAGES.LOAD_FAILED}
          </Text>
          <AppButton label="Thử lại" variant="outline" onPress={onRetry} />
        </View>
      ) : threads.length === 0 ? (
        <Text style={[text.base, { color: colors.mutedForeground }]}>
          {COMMENT_MESSAGES.NONE_YET}
        </Text>
      ) : (
        threads.map((thread) => {
          const common = { viewerId, now, canReply, onEdit, onDelete };
          return (
            <View key={thread.id} style={styles.thread}>
              <CommentRow
                comment={thread}
                hasReplies={thread.replies.length > 0}
                onReply={(target) => onReply(target, thread.id)}
                {...common}
              />
              {thread.replies.length > 0 ? (
                <View style={[styles.replies, { borderLeftColor: colors.border }]}>
                  {thread.replies.map((reply) => (
                    <CommentRow
                      key={reply.id}
                      comment={reply}
                      hasReplies={false}
                      onReply={(target) => onReply(target, thread.id)}
                      {...common}
                    />
                  ))}
                </View>
              ) : null}
            </View>
          );
        })
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: space[4] },
  error: { gap: space[3] },
  thread: { gap: space[3] },
  // Thụt vào khoảng 24 (12 + đường dọc 2 + 12, MASTER mục 7: mobile thụt 24)
  replies: { marginLeft: space[3], paddingLeft: space[3], borderLeftWidth: 2, gap: space[3] },
});
