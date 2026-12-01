import {
  commentCountLabel,
  DISLIKE_MESSAGES,
  dislikeCountLabel,
  LIKE_MESSAGES,
  likeCountLabel,
  type PostLikeState,
  SHARE_MESSAGES,
} from "@xom-nho/api";
import { Heart, MessageCircle, Share2, ThumbsDown } from "lucide-react-native";
import type { ReactNode } from "react";
import { Platform, Pressable, Share, StyleSheet, Text, View } from "react-native";
import { postWebUrl } from "@/lib/backend-url";
import { categoryBadgeColors, font, radius, space, text } from "@/theme";
import { useTheme } from "@/theme/use-theme";
import { usePostLike } from "../hooks/use-post-like";

const ICON = 20;
const numberFormat = new Intl.NumberFormat("vi-VN");

/**
 * Hàng hành động của thẻ bài (chốt 2026-12-01, "một hàng gọn", pages/mobile.md): trái là cặp Thích (tim, tô `rose`
 * khi đã thích, kèm số) + Không thích (chỉ biểu tượng, kèm số khi có), rồi Chia sẻ; phải là viên "N bình luận"
 * `accent` (nhìn cao 28, vùng bấm 44). Thích và Không thích loại trừ nhau, đổi ngay khi bấm (`usePostLike`).
 * Chia sẻ mở bảng chia sẻ của hệ điều hành với link web của bài (không biết địa chỉ web thì ẩn nút).
 */
export function PostEngagement({
  postId,
  slug,
  shareTitle,
  like,
  commentCount,
  onOpenComments,
}: {
  postId: string;
  slug: string;
  shareTitle: string;
  like: PostLikeState;
  commentCount: number;
  onOpenComments: () => void;
}) {
  const { colors, scheme } = useTheme();
  const { state, error, toggle } = usePostLike(postId, like);
  const shareUrl = postWebUrl(slug);
  const likedColor = categoryBadgeColors("rose", scheme).fg;
  const likeColor = state.liked ? likedColor : colors.foreground;

  async function share() {
    if (!shareUrl) return;
    // iOS nhận `url` riêng (xem trước link); Android chỉ có `message`
    await Share.share(
      Platform.OS === "ios"
        ? { url: shareUrl, message: shareTitle }
        : { message: `${shareTitle}\n${shareUrl}`, title: shareTitle },
    ).catch(() => {});
  }

  return (
    <View style={styles.block}>
      <View style={[styles.row, { borderTopColor: colors.border }]}>
        <View style={styles.group}>
          <ActionButton
            label={LIKE_MESSAGES.LIKE}
            hint={state.likeCount > 0 ? likeCountLabel(state.likeCount) : undefined}
            selected={state.liked}
            onPress={() => toggle("like")}
          >
            <Heart
              size={ICON}
              color={likeColor}
              fill={state.liked ? likedColor : "none"}
              strokeWidth={2}
            />
            <Text style={[text.sm, font.semibold, { color: likeColor }]}>
              {state.likeCount > 0 ? numberFormat.format(state.likeCount) : LIKE_MESSAGES.LIKE}
            </Text>
          </ActionButton>
          <ActionButton
            label={DISLIKE_MESSAGES.DISLIKE}
            hint={state.dislikeCount > 0 ? dislikeCountLabel(state.dislikeCount) : undefined}
            selected={state.disliked}
            onPress={() => toggle("dislike")}
          >
            <ThumbsDown
              size={ICON}
              color={colors.foreground}
              fill={state.disliked ? colors.foreground : "none"}
              strokeWidth={2}
            />
            {state.dislikeCount > 0 ? (
              <Text style={[text.sm, font.semibold, { color: colors.foreground }]}>
                {numberFormat.format(state.dislikeCount)}
              </Text>
            ) : null}
          </ActionButton>
          {shareUrl ? (
            <ActionButton label={SHARE_MESSAGES.SHARE} onPress={share}>
              <Share2 size={ICON} color={colors.foreground} strokeWidth={2} />
            </ActionButton>
          ) : null}
        </View>

        <Pressable
          onPress={onOpenComments}
          accessibilityRole="button"
          accessibilityLabel={commentCountLabel(commentCount)}
          hitSlop={8}
          style={({ pressed }) => [
            styles.commentsHit,
            { opacity: pressed && Platform.OS === "ios" ? 0.7 : 1 },
          ]}
        >
          <View style={[styles.comments, { backgroundColor: colors.accent }]}>
            <MessageCircle size={16} color={colors.accentForeground} strokeWidth={1.75} />
            <Text style={[text.sm, font.semibold, { color: colors.accentForeground }]}>
              {commentCountLabel(commentCount)}
            </Text>
          </View>
        </Pressable>
      </View>
      {error ? (
        <Text
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          style={[text.sm, font.medium, { color: colors.destructive }]}
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
}

/** Nút trong hàng hành động: cao 44, rộng tối thiểu 44, phản hồi khi nhấn không xô bố cục (pages/mobile.md). */
function ActionButton({
  label,
  hint,
  selected,
  onPress,
  children,
}: {
  label: string;
  hint?: string;
  selected?: boolean;
  onPress: () => void;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={selected === undefined ? undefined : { selected }}
      android_ripple={{ color: colors.muted, borderless: false }}
      style={({ pressed }) => [
        styles.action,
        { opacity: pressed && Platform.OS === "ios" ? 0.7 : 1 },
      ]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  block: { gap: space[1] },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: space[2],
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: space[1],
  },
  group: { flexDirection: "row", alignItems: "center", marginLeft: -space[2] },
  action: {
    minWidth: 44,
    minHeight: 44,
    paddingHorizontal: space[2],
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space[1],
    borderRadius: radius.full,
    overflow: "hidden",
  },
  commentsHit: { minHeight: 44, justifyContent: "center" },
  comments: {
    flexDirection: "row",
    alignItems: "center",
    gap: space[1],
    minHeight: 28,
    paddingHorizontal: space[3],
    borderRadius: radius.full,
  },
});
