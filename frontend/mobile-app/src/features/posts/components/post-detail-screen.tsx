import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  archivedNote,
  COMMENT_MESSAGES,
  CONTENT_FORMATS,
  countComments,
  ERROR_MESSAGES,
  formatDateTime,
  POST_MESSAGES,
  POST_STATUSES,
  type PostDetail,
  rejectedNote,
} from "@xom-nho/api";
import { isApiError } from "@xom-nho/api/api-client";
import { useRouter } from "expo-router";
import { Ellipsis, FileQuestion, Pencil, Trash2 } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ActionSheet } from "@/components/action-sheet";
import { Avatar } from "@/components/avatar";
import { UserLink } from "@/components/user-link";
import { BackButton } from "@/components/back-button";
import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { GlassPanel } from "@/components/glass";
import { useMe } from "@/features/auth";
import { useComments } from "@/features/comments/api/use-comments";
import { type ReplyTarget, CommentComposer } from "@/features/comments/components/comment-composer";
import { CommentSection } from "@/features/comments/components/comment-section";
import { api } from "@/lib/api";
import { font, layout, radius, space, text } from "@/theme";
import { useTheme } from "@/theme/use-theme";
import { invalidatePostLists } from "../api/invalidate-post-lists";
import { firstViewThisSession } from "../lib/view-once";
import { CategoryBadge } from "./category-badge";
import { MarkdownView, PlainContent } from "./markdown-view";
import { PostEngagement } from "./post-engagement";
import { PostMediaGallery } from "./post-media-gallery";

const numberFormat = new Intl.NumberFormat("vi-VN");
export const postDetailQueryKey = (slug: string) => ["posts", "detail", slug] as const;

/**
 * Màn chi tiết bài (`bai-viet/[slug]`, deep link `xomnho://bai-viet/<slug>`; MASTER mục 7 "Trang chi tiết bài",
 * pages/mobile.md). Một tấm `glass-strong`: badge danh mục, tiêu đề, tác giả (avatar 40, tên, giờ đăng · lượt đọc),
 * lý do ẩn cho tác giả, thân bài (Markdown hay chữ thường, Lora), ảnh, video, thẻ, hàng hành động, khối bình luận.
 * Ô bình luận dính đáy, đẩy lên theo bàn phím. Bài của mình có nút "…": Sửa bài (màn `sua-bai/[slug]`), Xóa bài.
 */
export function PostDetailScreen({ slug }: { slug: string }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { me } = useMe();
  const post = useQuery({
    queryKey: postDetailQueryKey(slug),
    enabled: Boolean(slug),
    queryFn: async ({ signal }) => (await api.posts.get(slug, signal)).data,
    // Không có bài (404) thì không thử lại
    retry: (count, error) => !(isApiError(error) && error.status === 404) && count < 2,
  });

  useEffect(() => {
    const data = post.data;
    if (data && data.status === POST_STATUSES.PUBLISHED && firstViewThisSession(data.id)) {
      api.posts.view(data.id).catch(() => {});
    }
  }, [post.data]);

  const header = (
    <View style={[styles.topBar, { paddingTop: insets.top + space[2] }]}>
      <BackButton />
    </View>
  );

  if (post.isPending) {
    return (
      <View style={styles.screen}>
        {header}
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} accessibilityLabel={POST_MESSAGES.LOADING} />
        </View>
      </View>
    );
  }

  if (post.isError) {
    const notFound = isApiError(post.error) && post.error.status === 404;
    return (
      <View style={styles.screen}>
        {header}
        <View style={styles.padded}>
          {notFound ? (
            <EmptyState
              icon={<FileQuestion size={22} color={colors.accentForeground} strokeWidth={2} />}
              title={ERROR_MESSAGES.NOT_FOUND}
            />
          ) : (
            <ErrorState
              message="Chưa mở được bài. Bạn thử lại sau ít phút nhé."
              onRetry={() => void post.refetch()}
              retrying={post.isFetching}
            />
          )}
        </View>
      </View>
    );
  }

  return <PostDetailBody post={post.data} viewer={me} />;
}

function PostDetailBody({ post, viewer }: { post: PostDetail; viewer: { id: string } | null }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const queryClient = useQueryClient();
  const comments = useComments(post.id);
  const [now] = useState(() => new Date());
  const [replyTo, setReplyTo] = useState<ReplyTarget | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const scroll = useRef<ScrollViewInstance>(null);
  const commentsY = useRef(0);

  const published = post.status === POST_STATUSES.PUBLISHED;
  const own = viewer !== null && viewer.id === post.author.id;
  const canComment = published && viewer !== null;
  const note =
    post.status === POST_STATUSES.ARCHIVED
      ? archivedNote(post.rejectReason)
      : post.status === POST_STATUSES.REJECTED
        ? rejectedNote(post.rejectReason)
        : null;
  const commentCount = comments.isSuccess ? countComments(comments.threads) : post.commentCount;

  function confirmDelete() {
    Alert.alert(POST_MESSAGES.DELETE_TITLE, POST_MESSAGES.DELETE_DESCRIPTION, [
      { text: POST_MESSAGES.DELETE_CANCEL, style: "cancel" },
      {
        text: POST_MESSAGES.DELETE_CONFIRM,
        style: "destructive",
        onPress: () => {
          api.posts
            .remove(post.id)
            .then(() => {
              void invalidatePostLists(queryClient);
              queryClient.removeQueries({ queryKey: postDetailQueryKey(post.slug) });
              router.replace("/");
            })
            .catch((error: unknown) => {
              Alert.alert(isApiError(error) ? error.message : ERROR_MESSAGES.INTERNAL_ERROR);
            });
        },
      },
    ]);
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        ref={scroll}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingTop: insets.top + space[2] }]}
      >
        <View style={styles.topRow}>
          <BackButton />
          {own ? (
            <Pressable
              onPress={() => setMenuOpen(true)}
              accessibilityRole="button"
              accessibilityLabel={POST_MESSAGES.ACTIONS}
              style={({ pressed }) => [styles.more, { opacity: pressed ? 0.7 : 1 }]}
            >
              <Ellipsis size={22} color={colors.foreground} strokeWidth={2} />
            </Pressable>
          ) : null}
        </View>

        <GlassPanel strength="strong" style={styles.panel}>
          <CategoryBadge category={post.category} />
          {post.title ? (
            <Text
              accessibilityRole="header"
              style={[text["2xl"], font.bold, { color: colors.foreground }]}
            >
              {post.title}
            </Text>
          ) : null}

          <View style={styles.author}>
            {/* Avatar, tên mở hồ sơ tác giả (chốt 2026-12-02) */}
            <UserLink user={post.author} hitSlop={4}>
              <Avatar user={post.author} size={40} self={own} />
            </UserLink>
            <View style={styles.authorText}>
              <UserLink
                user={post.author}
                hitSlop={{ top: 10, bottom: 10 }}
                hiddenFromReader
                style={styles.authorName}
              >
                <Text style={[text.base, font.medium, { color: colors.foreground }]}>
                  {post.author.name}
                </Text>
              </UserLink>
              <Text style={[text.sm, { color: colors.mutedForeground }]}>
                {post.publishedAt ? `${formatDateTime(post.publishedAt, now)} · ` : ""}
                {numberFormat.format(post.viewCount)} lượt đọc
              </Text>
            </View>
          </View>

          {note ? (
            <View
              accessibilityRole="alert"
              style={[
                styles.note,
                { borderColor: colors.destructive, backgroundColor: colors.card },
              ]}
            >
              <Text style={[text.sm, font.medium, { color: colors.destructive }]}>{note}</Text>
            </View>
          ) : null}

          {post.content.trim() ? (
            post.contentFormat === CONTENT_FORMATS.PLAIN ? (
              <PlainContent source={post.content} />
            ) : (
              <MarkdownView source={post.content} />
            )
          ) : null}

          <PostMediaGallery media={post.media} authorName={post.author.name} />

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

          {published ? (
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
              commentCount={commentCount}
              onOpenComments={() =>
                scroll.current?.scrollTo({ y: commentsY.current, animated: true })
              }
            />
          ) : null}

          <View
            style={[styles.comments, { borderTopColor: colors.border }]}
            onLayout={(event) => {
              commentsY.current = event.nativeEvent.layout.y;
            }}
          >
            <CommentSection
              threads={comments.threads}
              isPending={comments.isPending}
              isError={comments.isError}
              onRetry={() => void comments.refetch()}
              viewerId={viewer?.id}
              now={now}
              canReply={canComment}
              onReply={(target, rootId) => setReplyTo({ target, rootId })}
              onEdit={comments.edit}
              onDelete={comments.remove}
            />
            {!published ? (
              <Text style={[text.sm, { color: colors.mutedForeground }]}>
                {COMMENT_MESSAGES.POST_CLOSED}
              </Text>
            ) : null}
          </View>
        </GlassPanel>
      </ScrollView>

      {canComment && viewer ? (
        <CommentComposer
          viewerId={viewer.id}
          replyTo={replyTo}
          onCancelReply={() => setReplyTo(null)}
          onSend={(content, parentId) => comments.create(content, parentId)}
        />
      ) : (
        <View style={{ height: insets.bottom }} />
      )}

      <ActionSheet
        visible={menuOpen}
        title={POST_MESSAGES.ACTIONS}
        onClose={() => setMenuOpen(false)}
        actions={[
          {
            label: POST_MESSAGES.EDIT,
            icon: <Pencil size={20} color={colors.foreground} strokeWidth={2} />,
            onPress: () =>
              router.push({ pathname: "/sua-bai/[slug]", params: { slug: post.slug } }),
          },
          {
            label: POST_MESSAGES.DELETE,
            destructive: true,
            icon: <Trash2 size={20} color={colors.destructive} strokeWidth={2} />,
            onPress: confirmDelete,
          },
        ]}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  topBar: { paddingHorizontal: layout.gutter.phone },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  padded: { paddingHorizontal: layout.gutter.phone, paddingTop: space[3] },
  content: { paddingHorizontal: layout.gutter.phone, paddingBottom: space[6], gap: space[3] },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  more: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  panel: { padding: space[4], gap: space[4] },
  author: { flexDirection: "row", alignItems: "center", gap: space[3] },
  authorText: { flex: 1 },
  authorName: { alignSelf: "flex-start" },
  note: { borderWidth: 1, borderRadius: radius.md, padding: space[3] },
  tags: { flexDirection: "row", flexWrap: "wrap", columnGap: space[3], rowGap: space[1] },
  comments: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: space[4], gap: space[3] },
});
