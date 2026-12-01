import { formatDateTime, type PostListItem } from "@xom-nho/api";
import { useRouter } from "expo-router";
import { memo } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { Avatar } from "@/components/avatar";
import { GlassPanel } from "@/components/glass";
import { font, space, text } from "@/theme";
import { useTheme } from "@/theme/use-theme";
import { CategoryBadge } from "./category-badge";
import { LatestComments } from "./latest-comments";
import { PostEngagement } from "./post-engagement";
import { mediaSummary } from "../lib/media-summary";
import { PostMediaGrid } from "./post-media-grid";

/** Câu đọc cho trình đọc màn hình khi bấm mở bài: tiêu đề, hay đầu nội dung với bài không tiêu đề. */
function openLabel(post: PostListItem): string {
  const lead = post.title || post.excerpt.slice(0, 80) || "Bài viết";
  const media = post.media.length > 0 ? `, ${mediaSummary(post.media)}` : "";
  return `${lead}. Bài của ${post.author.name}${media}`;
}

/**
 * Thẻ bài trong feed (docs/tinh-nang.md mục 2.1, MASTER mục 7, pages/mobile.md): tấm `glass` bo `radius-xl`.
 * Tác giả lên đầu (chốt 2026-12-01: avatar, tên, giờ đăng cụ thể, badge danh mục) vì nhiều bài không có tiêu đề;
 * rồi tiêu đề + tóm tắt 2 dòng, hay đầu nội dung 4 dòng khi không có tiêu đề; lưới ảnh, video; thẻ; hàng hành động;
 * tối đa 2 bình luận xem trước. Phần trên (tác giả tới thẻ) là một vùng bấm mở bài; các nút bên dưới bấm riêng.
 * Bọc `memo`: `now` phải ổn định (feed chỉ đổi khi kéo để làm mới).
 */
export const PostCard = memo(function PostCard({
  post,
  now,
  viewerId,
}: {
  post: PostListItem;
  now: Date;
  viewerId?: string;
}) {
  const { colors } = useTheme();
  const router = useRouter();
  const open = () => router.push({ pathname: "/bai-viet/[slug]", params: { slug: post.slug } });

  return (
    <GlassPanel style={styles.card}>
      <Pressable
        onPress={open}
        accessibilityRole="link"
        accessibilityLabel={openLabel(post)}
        style={({ pressed }) => [
          styles.body,
          { opacity: pressed && Platform.OS === "ios" ? 0.7 : 1 },
        ]}
      >
        <View style={styles.author}>
          <Avatar user={post.author} size={36} self={post.author.id === viewerId} />
          <View style={styles.authorText}>
            <Text style={[text.base, font.semibold, { color: colors.foreground }]}>
              {post.author.name}
            </Text>
            {post.publishedAt ? (
              <Text style={[text.sm, { color: colors.mutedForeground }]}>
                {formatDateTime(post.publishedAt, now)}
              </Text>
            ) : null}
          </View>
          <CategoryBadge category={post.category} />
        </View>

        {post.title ? (
          <View style={styles.textBlock}>
            <Text style={[text.lg, font.semibold, { color: colors.foreground }]}>{post.title}</Text>
            {post.excerpt ? (
              <Text numberOfLines={2} style={[text.base, { color: colors.mutedForeground }]}>
                {post.excerpt}
              </Text>
            ) : null}
          </View>
        ) : post.excerpt ? (
          <Text numberOfLines={4} style={[text.base, { color: colors.foreground }]}>
            {post.excerpt}
          </Text>
        ) : null}

        <PostMediaGrid media={post.media} />

        {post.tags.length > 0 ? (
          <View
            accessibilityLabel={`Thẻ: ${post.tags.map((tag) => tag.name).join(", ")}`}
            style={styles.tags}
          >
            {post.tags.map((tag) => (
              <Text key={tag.slug} style={[text.sm, { color: colors.mutedForeground }]}>
                {tag.name}
              </Text>
            ))}
          </View>
        ) : null}
      </Pressable>

      <PostEngagement
        postId={post.id}
        slug={post.slug}
        shareTitle={post.title || `Bài của ${post.author.name}`}
        like={{
          liked: post.likedByMe,
          likeCount: post.likeCount,
          disliked: post.dislikedByMe,
          dislikeCount: post.dislikeCount,
        }}
        commentCount={post.commentCount}
        onOpenComments={open}
      />
      <LatestComments comments={post.latestComments} />
    </GlassPanel>
  );
});

const styles = StyleSheet.create({
  card: { padding: space[4], gap: space[3] },
  body: { gap: space[3] },
  author: { flexDirection: "row", alignItems: "center", gap: space[3], flexWrap: "wrap" },
  authorText: { flex: 1, minWidth: 120 },
  textBlock: { gap: space[1] },
  tags: { flexDirection: "row", flexWrap: "wrap", columnGap: space[3], rowGap: space[1] },
});
