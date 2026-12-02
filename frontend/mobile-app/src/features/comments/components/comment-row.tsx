import {
  COMMENT_MESSAGES,
  COMMENT_STATUS_LABELS,
  COMMENT_STATUSES,
  commentErrorText,
  type CommentItem,
  formatRelativeTime,
  updateCommentSchema,
} from "@xom-nho/api";
import { useState } from "react";
import { Alert, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Avatar } from "@/components/avatar";
import { UserLink } from "@/components/user-link";
import { font, radius, space, text } from "@/theme";
import { useTheme } from "@/theme/use-theme";

/**
 * Một bình luận (MASTER mục 7 "Trang chi tiết bài", pages/mobile.md): avatar 32, tên, thời gian ("· đã sửa"), nội
 * dung chữ thường giữ xuống dòng. Dưới là nút chữ "Trả lời" (và "Sửa", "Xóa" cho người viết), cao 44. Sửa ngay tại
 * chỗ; xóa hỏi lại (xóa bình luận gốc mất cả các trả lời). Bình luận đã ẩn (chỉ trưởng xóm thấy): mờ 60%, nhãn "Đã ẩn".
 */
export function CommentRow({
  comment,
  viewerId,
  now,
  hasReplies,
  canReply,
  onReply,
  onEdit,
  onDelete,
}: {
  comment: CommentItem;
  viewerId?: string;
  now: Date;
  /** Bình luận gốc đang có trả lời: hỏi lại nói rõ mất cả các trả lời */
  hasReplies: boolean;
  /** Bài còn nhận bình luận */
  canReply: boolean;
  onReply: (target: CommentItem) => void;
  onEdit: (id: string, content: string) => Promise<unknown>;
  onDelete: (id: string) => Promise<unknown>;
}) {
  const { colors } = useTheme();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(comment.content);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hidden = comment.status === COMMENT_STATUSES.HIDDEN;
  const own = viewerId !== undefined && comment.author.id === viewerId;
  const editable = own && !hidden;

  async function save() {
    const parsed = updateCommentSchema.safeParse({ content: draft });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? COMMENT_MESSAGES.EMPTY);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onEdit(comment.id, parsed.data.content);
      setEditing(false);
    } catch (caught) {
      setError(commentErrorText(caught));
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete() {
    Alert.alert(
      COMMENT_MESSAGES.DELETE_TITLE,
      hasReplies ? COMMENT_MESSAGES.DELETE_WITH_REPLIES : COMMENT_MESSAGES.DELETE_DESCRIPTION,
      [
        { text: "Giữ lại", style: "cancel" },
        {
          text: "Xóa bình luận",
          style: "destructive",
          onPress: () => {
            onDelete(comment.id).catch((caught: unknown) => setError(commentErrorText(caught)));
          },
        },
      ],
    );
  }

  return (
    <View style={[styles.row, hidden ? styles.hidden : null]}>
      {/* Avatar, tên mở hồ sơ người bình luận (chốt 2026-12-02); avatar 32 + hitSlop đủ vùng chạm 44 */}
      <UserLink user={comment.author} hitSlop={6}>
        <Avatar user={comment.author} size={32} self={own} />
      </UserLink>
      <View style={styles.main}>
        <View style={styles.meta}>
          <UserLink user={comment.author} hitSlop={{ top: 12, bottom: 12 }} hiddenFromReader>
            <Text style={[text.sm, font.semibold, { color: colors.foreground }]}>
              {comment.author.name}
            </Text>
          </UserLink>
          <Text style={[text.sm, { color: colors.mutedForeground }]}>
            {formatRelativeTime(comment.createdAt, now)}
            {comment.editedAt ? ` · ${COMMENT_MESSAGES.EDITED}` : ""}
          </Text>
          {hidden ? (
            <View style={[styles.hiddenBadge, { backgroundColor: colors.muted }]}>
              <Text style={[text.xs, font.semibold, { color: colors.mutedForeground }]}>
                {COMMENT_STATUS_LABELS.HIDDEN}
              </Text>
            </View>
          ) : null}
        </View>

        {editing ? (
          <View style={styles.editor}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              multiline
              autoFocus
              accessibilityLabel="Sửa bình luận"
              editable={!saving}
              style={[
                text.base,
                styles.input,
                {
                  color: colors.foreground,
                  borderColor: colors.ring,
                  backgroundColor: colors.card,
                },
              ]}
            />
            <View style={styles.actions}>
              <TextButton label="Lưu" onPress={save} disabled={saving} strong />
              <TextButton
                label="Hủy"
                onPress={() => {
                  setEditing(false);
                  setDraft(comment.content);
                  setError(null);
                }}
                disabled={saving}
              />
            </View>
          </View>
        ) : (
          <>
            <Text style={[text.base, { color: colors.foreground }]}>{comment.content}</Text>
            <View style={styles.actions}>
              {canReply && !hidden ? (
                <TextButton label="Trả lời" onPress={() => onReply(comment)} />
              ) : null}
              {editable ? (
                <>
                  <TextButton
                    label="Sửa"
                    onPress={() => {
                      setDraft(comment.content);
                      setEditing(true);
                    }}
                  />
                  <TextButton label="Xóa" onPress={confirmDelete} destructive />
                </>
              ) : null}
            </View>
          </>
        )}
        {error ? (
          <Text accessibilityRole="alert" style={[text.sm, { color: colors.destructive }]}>
            {error}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

/** Nút chữ dưới bình luận: cao 44 cho đủ vùng chạm, không biểu tượng để ba nút nằm một hàng (MASTER mục 7). */
function TextButton({
  label,
  onPress,
  disabled,
  destructive,
  strong,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  destructive?: boolean;
  strong?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: Boolean(disabled) }}
      style={({ pressed }) => [
        styles.textButton,
        { opacity: disabled ? 0.5 : pressed && Platform.OS === "ios" ? 0.7 : 1 },
      ]}
    >
      <Text
        style={[
          text.sm,
          strong ? font.bold : font.semibold,
          { color: destructive ? colors.destructive : colors.mutedForeground },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: space[3] },
  hidden: { opacity: 0.6 },
  main: { flex: 1, gap: space[1] },
  meta: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: space[2] },
  hiddenBadge: { paddingHorizontal: space[2], borderRadius: radius.full },
  editor: { gap: space[1] },
  input: {
    minHeight: 72,
    borderWidth: 2,
    borderRadius: radius.sm,
    paddingHorizontal: space[3],
    paddingVertical: space[2],
    textAlignVertical: "top",
  },
  actions: { flexDirection: "row", marginLeft: -space[2] },
  textButton: {
    minHeight: 44,
    minWidth: 44,
    justifyContent: "center",
    paddingHorizontal: space[2],
  },
});
