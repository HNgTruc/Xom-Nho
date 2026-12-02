import {
  ERROR_MESSAGES,
  FEED_MESSAGES,
  type PostListItem,
  RELATIONSHIP_STATUSES,
} from "@xom-nho/api";
import { isApiError } from "@xom-nho/api/api-client";
import { useRouter } from "expo-router";
import { FileText, UserX } from "lucide-react-native";
import { type ReactElement, useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  type ListRenderItem,
  RefreshControl,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BackButton } from "@/components/back-button";
import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { GlassPanel } from "@/components/glass";
import { LoadMoreFooter } from "@/components/load-more-footer";
import { useMe } from "@/features/auth";
import { PostCard } from "@/features/posts/components/post-card";
import { PostCardSkeleton } from "@/features/posts/components/post-card-skeleton";
import { layout, space } from "@/theme";
import { useTheme } from "@/theme/use-theme";
import { useAuthorPosts } from "../api/use-profile-posts";
import { useProfile } from "../api/use-profile";
import { ProfileHeader } from "./profile-header";

const keyExtractor = (post: PostListItem) => post.id;

/**
 * Hồ sơ một hàng xóm (`u/[username]`, docs/tinh-nang.md mục 1.3; mở từ avatar, tên tác giả ở màn chi tiết bài và ở
 * bình luận, chốt 2026-12-02): nút quay lại tròn 44, đầu hồ sơ, rồi bài đã đăng của người này (`GET
 * /posts?author=`) bằng thẻ bài như Trang chủ, cuộn vô hạn, kéo để làm mới. Hồ sơ của chính mình thì chuyển sang tab
 * Cá nhân. Không có người này: "Không tìm thấy". Nút Kết bạn, Nhắn tin thêm ở giai đoạn 6b.
 */
export function UserProfileScreen({ username }: { username: string }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { me } = useMe();
  const profile = useProfile(username);
  const isSelf = profile.data?.relationship.status === RELATIONSHIP_STATUSES.SELF;
  const posts = useAuthorPosts(username, Boolean(profile.data) && !isSelf);
  const [now, setNow] = useState(() => new Date());
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (isSelf) router.replace("/ca-nhan");
  }, [isSelf, router]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    setNow(new Date());
    await Promise.all([profile.refetch(), posts.refetch()]).catch(() => {});
    setRefreshing(false);
  }, [profile, posts]);

  const loadMore = useCallback(() => {
    if (posts.hasNextPage && !posts.isFetchingNextPage && !posts.isFetchNextPageError) {
      void posts.fetchNextPage();
    }
  }, [posts]);

  const renderItem: ListRenderItem<PostListItem> = useCallback(
    ({ item }) => <PostCard post={item} now={now} viewerId={me?.id} />,
    [me?.id, now],
  );

  const topBar = (
    <View style={styles.topBar}>
      <BackButton />
    </View>
  );

  if (!profile.data) {
    let body: ReactElement;
    if (profile.isError) {
      body =
        isApiError(profile.error) && profile.error.status === 404 ? (
          <EmptyState
            icon={<UserX size={22} color={colors.accentForeground} strokeWidth={2} />}
            title={ERROR_MESSAGES.NOT_FOUND}
          />
        ) : (
          <ErrorState
            message="Chưa tải được hồ sơ. Bạn thử lại sau ít phút nhé."
            onRetry={() => void profile.refetch()}
            retrying={profile.isFetching}
          />
        );
    } else {
      body = (
        <GlassPanel style={styles.loading}>
          <ActivityIndicator color={colors.primary} accessibilityLabel="Đang tải hồ sơ" />
        </GlassPanel>
      );
    }
    return (
      <View style={[styles.screen, styles.padded, { paddingTop: insets.top + space[2] }]}>
        {topBar}
        {body}
      </View>
    );
  }

  let empty: ReactElement;
  if (posts.isPending) {
    empty = (
      <View accessibilityLabel="Đang tải bài viết" style={styles.list}>
        <PostCardSkeleton />
        <PostCardSkeleton />
      </View>
    );
  } else if (posts.isError) {
    empty = (
      <ErrorState
        message={FEED_MESSAGES.LOAD_ERROR}
        onRetry={() => void posts.refetch()}
        retrying={posts.isFetching}
      />
    );
  } else {
    empty = (
      <EmptyState
        icon={<FileText size={22} color={colors.accentForeground} strokeWidth={2} />}
        title={FEED_MESSAGES.PROFILE_EMPTY}
      />
    );
  }

  return (
    <View style={styles.screen}>
      <FlatList
        data={isSelf ? [] : posts.posts}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        ListHeaderComponent={
          <View style={styles.header}>
            {topBar}
            <ProfileHeader profile={profile.data} />
          </View>
        }
        ListEmptyComponent={empty}
        ListFooterComponent={
          <LoadMoreFooter
            loading={posts.isFetchingNextPage}
            failed={posts.isFetchNextPageError}
            onRetry={() => void posts.fetchNextPage()}
          />
        }
        ItemSeparatorComponent={Separator}
        onEndReached={loadMore}
        onEndReachedThreshold={0.6}
        removeClippedSubviews
        contentContainerStyle={[
          styles.padded,
          { paddingTop: insets.top + space[2], paddingBottom: insets.bottom + space[6] },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
            progressViewOffset={insets.top}
          />
        }
      />
    </View>
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  padded: { paddingHorizontal: layout.gutter.phone },
  topBar: { flexDirection: "row" },
  header: { gap: space[3], marginBottom: space[3] },
  list: { gap: space[3] },
  loading: { minHeight: 240, marginTop: space[3], alignItems: "center", justifyContent: "center" },
  separator: { height: space[3] },
});
