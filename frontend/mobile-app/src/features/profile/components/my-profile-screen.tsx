import { FEED_MESSAGES, FRIEND_MESSAGES, type MyPostListItem } from "@xom-nho/api";
import { useFocusEffect, useIsFocused, useRouter } from "expo-router";
import { FileText, LogOut, Users } from "lucide-react-native";
import { type ReactElement, useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  type ListRenderItem,
  RefreshControl,
  StyleSheet,
  View,
} from "react-native";
import { ActionSheet } from "@/components/action-sheet";
import { AppButton } from "@/components/app-button";
import { BackendStatus } from "@/components/backend-status";
import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { GlassPanel } from "@/components/glass";
import { LoadMoreFooter } from "@/components/load-more-footer";
import { SegmentedTabs } from "@/components/segmented-tabs";
import { useTabChrome } from "@/components/tab-chrome";
import { TabHeader } from "@/components/tab-header";
import { useTabContentInsets } from "@/components/tab-screen";
import { useMe } from "@/features/auth";
import { FeedComposer } from "@/features/posts/components/feed-composer";
import { PostCard } from "@/features/posts/components/post-card";
import { PostCardSkeleton } from "@/features/posts/components/post-card-skeleton";
import { layout, space } from "@/theme";
import { useTheme } from "@/theme/use-theme";
import { type MyPostsTab, useMyPosts } from "../api/use-profile-posts";
import { useProfile } from "../api/use-profile";
import { useSignOut } from "../hooks/use-sign-out";
import { ProfileHeader } from "./profile-header";

/** Các ô bằng nhau 112 (pages/mobile.md, "Điều hướng"). */
const TAB_WIDTH = 112;
const TABS = [
  { value: "all", label: FEED_MESSAGES.MY_POSTS_ALL },
  { value: "hidden", label: FEED_MESSAGES.MY_POSTS_HIDDEN },
] as const satisfies readonly { value: MyPostsTab; label: string }[];
const keyExtractor = (post: MyPostListItem) => post.id;

/**
 * Tab Cá nhân: hồ sơ của mình (docs/tinh-nang.md mục 1.3, bản demo "Cá nhân", chốt 2026-12-02). Đầu hồ sơ có nút
 * "…" trên ảnh bìa (Bạn bè, Đăng xuất hỏi lại; đợt Cài đặt thêm Cài đặt), ô tạo bài một hàng như Trang chủ, tab Tất cả /
 * Đang ẩn (viên trượt), rồi bài của tôi (`GET /me/posts`, mọi trạng thái, mới tạo trước) bằng thẻ bài như Trang chủ;
 * bài chưa đăng hay đang ẩn có hộp trạng thái kèm lý do. Cuộn vô hạn, kéo để làm mới.
 */
export function MyProfileScreen() {
  const { colors } = useTheme();
  const { me, isError: meError, refetch: refetchMe } = useMe();
  const profile = useProfile(me?.username);
  const [tab, setTab] = useState<MyPostsTab>("all");
  const posts = useMyPosts(tab, Boolean(me));
  const chrome = useTabChrome();
  const insets = useTabContentInsets();
  const focused = useIsFocused();
  const { signingOut, confirmSignOut } = useSignOut();
  const [menuOpen, setMenuOpen] = useState(false);
  const router = useRouter();
  const [now, setNow] = useState(() => new Date());
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(useCallback(() => chrome.expand(), [chrome]));

  const refresh = useCallback(async () => {
    setRefreshing(true);
    setNow(new Date());
    chrome.expand();
    await Promise.all([profile.refetch(), posts.refetch()]).catch(() => {});
    setRefreshing(false);
  }, [chrome, profile, posts]);

  const loadMore = useCallback(() => {
    if (posts.hasNextPage && !posts.isFetchingNextPage && !posts.isFetchNextPageError) {
      void posts.fetchNextPage();
    }
  }, [posts]);

  const renderItem: ListRenderItem<MyPostListItem> = useCallback(
    ({ item: { status, rejectReason, createdAt, ...post } }) => (
      <PostCard
        post={post}
        now={now}
        viewerId={me?.id}
        moderation={{ status, rejectReason, createdAt }}
      />
    ),
    [me?.id, now],
  );

  let profileBlock: ReactElement;
  if (profile.data) {
    profileBlock = <ProfileHeader profile={profile.data} self onMore={() => setMenuOpen(true)} />;
  } else if (profile.isError || meError) {
    profileBlock = (
      <View style={styles.list}>
        <ErrorState
          message="Chưa tải được hồ sơ của bạn. Bạn thử lại sau ít phút nhé."
          onRetry={() => void (meError ? refetchMe() : profile.refetch())}
          retrying={profile.isFetching}
        />
        {/* Lỗi tải hồ sơ hay do app chưa gọi được backend: hiện kết nối để dễ tìm nguyên nhân, và vẫn đăng xuất được */}
        <GlassPanel style={styles.diagnostic}>
          <BackendStatus />
          <AppButton
            variant="outline"
            label="Đăng xuất"
            onPress={confirmSignOut}
            loading={signingOut}
            icon={<LogOut size={18} color={colors.foreground} strokeWidth={2} />}
          />
        </GlassPanel>
      </View>
    );
  } else {
    profileBlock = (
      <GlassPanel style={styles.loading}>
        <ActivityIndicator color={colors.primary} accessibilityLabel="Đang tải hồ sơ" />
      </GlassPanel>
    );
  }

  const header = (
    <View style={styles.header}>
      {profileBlock}
      {me ? <FeedComposer name={me.name} /> : null}
      <SegmentedTabs
        options={TABS}
        value={tab}
        onChange={setTab}
        cellWidth={TAB_WIDTH}
        accessibilityLabel="Lọc bài của bạn"
      />
    </View>
  );

  let empty: ReactElement;
  if (posts.isPending) {
    empty = (
      <View accessibilityLabel="Đang tải bài của bạn" style={styles.list}>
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
        title={tab === "hidden" ? FEED_MESSAGES.MY_HIDDEN_EMPTY : FEED_MESSAGES.MY_PROFILE_EMPTY}
      />
    );
  }

  return (
    // Tab đang ẩn phải tự ẩn hẳn (nền trong suốt), như `TabScreen`
    <View style={[styles.screen, focused ? null : styles.hidden]}>
      <FlatList
        data={posts.posts}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        ListHeaderComponent={header}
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
        onScroll={chrome.onScroll}
        scrollEventThrottle={16}
        removeClippedSubviews
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top, paddingBottom: insets.bottom },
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
      <TabHeader />

      <ActionSheet
        visible={menuOpen}
        title="Tài khoản"
        onClose={() => setMenuOpen(false)}
        actions={[
          {
            label: FRIEND_MESSAGES.PAGE_TITLE,
            icon: <Users size={20} color={colors.foreground} strokeWidth={2} />,
            onPress: () => router.push("/ban-be"),
          },
          {
            label: signingOut ? "Đang đăng xuất…" : "Đăng xuất",
            icon: <LogOut size={20} color={colors.foreground} strokeWidth={2} />,
            onPress: confirmSignOut,
          },
        ]}
      />
    </View>
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  hidden: { display: "none" },
  content: { paddingHorizontal: layout.gutter.phone },
  header: { gap: space[3], marginBottom: space[3] },
  list: { gap: space[3] },
  loading: { minHeight: 240, alignItems: "center", justifyContent: "center" },
  diagnostic: { padding: space[4], gap: space[4] },
  separator: { height: space[3] },
});
