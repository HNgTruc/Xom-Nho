import {
  COMMENT_MESSAGES,
  commentErrorText,
  type CommentItem,
  commentReplyLabel,
  createCommentSchema,
  mentionPrefix,
} from "@xom-nho/api";
import { SendHorizontal, X } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  type TextInputInstance,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { GlassBar } from "@/components/glass";
import { font, radius, space, text } from "@/theme";
import { useTheme } from "@/theme/use-theme";

export interface ReplyTarget {
  target: CommentItem;
  /** Bình luận gốc của nhánh: trả lời luôn gắn vào đây (một cấp) */
  rootId: string;
}

/**
 * Ô viết bình luận dính đáy màn hình chi tiết bài, trên vùng an toàn (pages/mobile.md, "Bàn phím và form"). Nhãn
 * luôn hiện: "Bình luận của bạn", hay "Trả lời {tên}" kèm nút bỏ trả lời. Trả lời một trả lời của người khác thì điền
 * sẵn "@tên " (`mentionPrefix`, như web). Kiểm tra bằng cùng schema Zod với backend; lỗi hiện ngay dưới ô.
 */
export function CommentComposer({
  viewerId,
  replyTo,
  onCancelReply,
  onSend,
}: {
  viewerId: string;
  replyTo: ReplyTarget | null;
  onCancelReply: () => void;
  onSend: (content: string, parentId?: string) => Promise<unknown>;
}) {
  const { colors, glass } = useTheme();
  const insets = useSafeAreaInsets();
  const input = useRef<TextInputInstance>(null);
  const [content, setContent] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Bấm "Trả lời": điền sẵn "@tên " (đổi state ngay lúc vẽ khi mục trả lời đổi), rồi đưa con trỏ vào ô
  const [shownReply, setShownReply] = useState<ReplyTarget | null>(null);
  if (replyTo !== shownReply) {
    setShownReply(replyTo);
    if (replyTo) {
      setContent(mentionPrefix(replyTo.target, viewerId));
      setError(null);
    }
  }
  useEffect(() => {
    if (replyTo) input.current?.focus();
  }, [replyTo]);

  async function send() {
    const parsed = createCommentSchema.safeParse({ content, parentId: replyTo?.rootId });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? COMMENT_MESSAGES.EMPTY);
      return;
    }
    setSending(true);
    setError(null);
    try {
      await onSend(parsed.data.content, parsed.data.parentId);
      setContent("");
      if (replyTo) onCancelReply();
      input.current?.blur();
    } catch (caught) {
      setError(commentErrorText(caught));
    } finally {
      setSending(false);
    }
  }

  const label = replyTo
    ? commentReplyLabel(replyTo.target.author.name)
    : COMMENT_MESSAGES.FORM_LABEL;
  const submitLabel = replyTo ? COMMENT_MESSAGES.REPLY_SUBMIT : COMMENT_MESSAGES.SUBMIT;

  return (
    <GlassBar
      overContent
      style={[styles.bar, { paddingBottom: Math.max(insets.bottom, space[2]) }]}
    >
      <View style={styles.labelRow}>
        <Text style={[text.sm, font.medium, { color: colors.foreground }]}>{label}</Text>
        {replyTo ? (
          <Pressable
            onPress={() => {
              onCancelReply();
              setContent("");
              setError(null);
            }}
            accessibilityRole="button"
            accessibilityLabel="Bỏ trả lời"
            hitSlop={10}
            style={({ pressed }) => [styles.cancel, { opacity: pressed ? 0.7 : 1 }]}
          >
            <X size={18} color={colors.mutedForeground} strokeWidth={2} />
          </Pressable>
        ) : null}
      </View>
      <View style={styles.inputRow}>
        <TextInput
          ref={input}
          value={content}
          onChangeText={setContent}
          multiline
          accessibilityLabel={label}
          accessibilityHint={error ?? undefined}
          editable={!sending}
          style={[
            text.base,
            styles.input,
            {
              color: colors.foreground,
              backgroundColor: colors.card,
              borderColor: error ? colors.destructive : colors.input,
            },
          ]}
        />
        <Pressable
          onPress={send}
          disabled={sending}
          accessibilityRole="button"
          accessibilityLabel={submitLabel}
          accessibilityState={{ disabled: sending, busy: sending }}
          style={({ pressed }) => [
            styles.send,
            {
              backgroundColor: glass.primary,
              opacity: sending ? 0.6 : pressed && Platform.OS === "ios" ? 0.7 : 1,
            },
          ]}
        >
          {sending ? (
            <ActivityIndicator size="small" color={colors.primaryForeground} />
          ) : (
            <SendHorizontal size={20} color={colors.primaryForeground} strokeWidth={2} />
          )}
        </Pressable>
      </View>
      {error ? (
        <Text
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          style={[text.sm, { color: colors.destructive }]}
        >
          {error}
        </Text>
      ) : null}
    </GlassBar>
  );
}

const styles = StyleSheet.create({
  bar: {
    borderLeftWidth: 0,
    borderRightWidth: 0,
    borderBottomWidth: 0,
    paddingHorizontal: space[4],
    paddingTop: space[2],
    gap: space[2],
  },
  labelRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  cancel: { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
  inputRow: { flexDirection: "row", alignItems: "flex-end", gap: space[2] },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    borderWidth: 1,
    borderRadius: radius.lg,
    paddingHorizontal: space[3],
    paddingVertical: space[2],
    textAlignVertical: "top",
  },
  send: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
});
