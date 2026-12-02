import {
  COMPOSER_MESSAGES,
  FEED_MESSAGES,
  POST_SORTS,
  type PostListItem,
  type PostSort,
} from "@xom-nho/api";
import { useFocusEffect, useIsFocused, useLocalSearchParams, useRouter } from "expo-router";
import { CircleCheck, House } from "lucide-react-native";
import { type ReactElement, useCallback, useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  ActivityIndicator,
  FlatList,
  type ListRenderItem,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { useTabChrome } from "@/components/tab-chrome";
import { TabHeader } from "@/components/tab-header";
import { useTabContentInsets } from "@/components/tab-screen";
import { useMe } from "@/features/auth";
import { useAccessibilityPrefs } from "@/lib/accessibility-prefs";
import { font, layout, radius, space, text } from "@/theme";
import { useTheme } from "@/theme/use-theme";
import { useFeed } from "../api/use-feed";
import { FeedComposer } from "./feed-composer";
import { PostCard } from "./post-card";
import { PostCardSkeleton } from "./post-card-skeleton";
import { SortTabs } from "./sort-tabs";

const SKELETON_COUNT = 3;
const keyExtractor = (post: PostListItem) => post.id;

/**
 * Tab Trang chủ (docs/tinh-nang.md mục 2.1, pages/mobile.md "Danh sách"): ô tạo bài, tab Mới / Nhiều người đọc,
 * bảng tin cuộn vô hạn (tới gần cuối thì tải 10 bài nữa, chân danh sách "Đang tải thêm…"), kéo xuống để làm mới.
 * Đủ bốn trạng thái: đang tải (khung chờ cùng hình thẻ), lỗi (nút Thử lại), trống, có bài. Cuộn thì header và thanh
 * tab co lại (`useTabChrome`). Vừa đăng bài ở tab Viết (`posted` trên đường dẫn): về tab Mới, cuộn lên đầu, báo
 * "Bài của bạn đã lên xóm." 5 giây.
 */
export function HomeScreen() {
  const { colors } = useTheme();
  const { me } = useMe();
  const [sort, setSort] = useState<PostSort>(POST_SORTS.NEW);
  const feed = useFeed(sort);
  const chrome = useTabChrome();
  const insets = useTabContentInsets();
  const focused = useIsFocused();
  // Giờ "14:05, hôm nay" tính theo mốc này: chỉ đổi khi kéo để làm mới, để thẻ bài (memo) không vẽ lại khi cuộn
  const [now, setNow] = useState(() => new Date());
  const [refreshing, setRefreshing] = useState(false);
  const list = useRef<FlatList<PostListItem>>(null);
  const router = useRouter();
  const { posted } = useLocalSearchParams<{ posted?: string }>();
  const { reduceMotion } = useAccessibilityPrefs();
  const [announcement, setAnnouncement] = useState("");

  useFocusEffect(useCallback(() => chrome.expand(), [chrome]));

  // Vừa đăng bài (bảng tin đã làm mới ở tab Viết): về tab Mới và hiện câu báo ngay trong lần vẽ này, rồi effect
  // cuộn lên đầu, đọc câu báo cho trình đọc màn hình và xóa dấu `posted` trên đường dẫn
  const [handledPost, setHandledPost] = useState<string | undefined>();
  if (posted && posted !== handledPost) {
    setHandledPost(posted);
    setSort(POST_SORTS.NEW);
    setAnnouncement(COMPOSER_MESSAGES.PUBLISHED);
  }

  useEffect(() => {
    if (!posted) return;
    // Mốc giờ mới để bài vừa đăng không hiện giờ "trong tương lai" so với mốc cũ
    // (không hủy khi effect chạy lại: `setParams` ngay dưới làm effect chạy lại trước khi frame tới)
    requestAnimationFrame(() => setNow(new Date()));
    chrome.expand();
    list.current?.scrollToOffset({ offset: 0, animated: !reduceMotion });
    AccessibilityInfo.announceForAccessibility(COMPOSER_MESSAGES.PUBLISHED);
    router.setParams({ posted: undefined });
  }, [posted, chrome, reduceMotion, router]);

  useEffect(() => {
    if (!announcement) return;
    const timer = setTimeout(() => setAnnouncement(""), 5000);
    return () => clearTimeout(timer);
  }, [announcement]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    setNow(new Date());
    chrome.expand();
    await feed.refetch().catch(() => {});
    setRefreshing(false);
  }, [chrome, feed]);

  const loadMore = useCallback(() => {
    if (feed.hasNextPage && !feed.isFetchingNextPage && !feed.isFetchNextPageError) {
      void feed.fetchNextPage();
    }
  }, [feed]);

  const renderItem: ListRenderItem<PostListItem> = useCallback(
    ({ item }) => <PostCard post={item} now={now} viewerId={me?.id} />,
    [me?.id, now],
  );

  const header = (
    <View style={styles.header}>
      {announcement ? (
        <View style={[styles.notice, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <CircleCheck size={18} color={colors.foreground} strokeWidth={2} />
          <Text style={[text.sm, font.medium, styles.noticeText, { color: colors.foreground }]}>
            {announcement}
          </Text>
        </View>
      ) : null}
      {me ? <FeedComposer name={me.name} /> : null}
      <SortTabs value={sort} onChange={setSort} />
    </View>
  );

  let empty: ReactElement | null = null;
  if (feed.isPending) {
    empty = (
      <View accessibilityLabel="Đang tải bài viết" style={styles.list}>
        {Array.from({ length: SKELETON_COUNT }, (_, index) => (
          <PostCardSkeleton key={index} />
        ))}
      </View>
    );
  } else if (feed.isError) {
    empty = (
      <ErrorState
        message={FEED_MESSAGES.LOAD_ERROR}
        onRetry={() => void feed.refetch()}
        retrying={feed.isFetching}
      />
    );
  } else {
    empty = (
      <EmptyState
        icon={<House size={22} color={colors.accentForeground} strokeWidth={2} />}
        title={FEED_MESSAGES.EMPTY}
      />
    );
  }

  const footer = feed.isFetchingNextPage ? (
    <View style={[styles.footer, { backgroundColor: colors.card }]}>
      <ActivityIndicator size="small" color={colors.primary} />
      <Text style={[text.sm, { color: colors.mutedForeground }]}>Đang tải thêm…</Text>
    </View>
  ) : feed.isFetchNextPageError ? (
    <Pressable
      onPress={() => void feed.fetchNextPage()}
      accessibilityRole="button"
      style={[styles.footer, { backgroundColor: colors.card }]}
    >
      <Text style={[text.sm, font.medium, { color: colors.destructive }]}>
        Chưa tải thêm được. Bấm để thử lại.
      </Text>
    </Pressable>
  ) : null;

  return (
    // Tab đang ẩn phải tự ẩn hẳn (nền trong suốt), như `TabScreen`
    <View style={[styles.screen, focused ? null : styles.hidden]}>
      <FlatList
        ref={list}
        data={feed.posts}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        ListFooterComponent={footer ?? undefined}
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
  notice: {
    flexDirection: "row",
    alignItems: "center",
    gap: space[2],
    minHeight: 44,
    paddingHorizontal: space[4],
    paddingVertical: space[2],
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  noticeText: { flex: 1 },
  list: { gap: space[3] },
  separator: { height: space[3] },
  footer: {
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: space[2],
    minHeight: 44,
    marginTop: space[3],
    paddingHorizontal: space[4],
    borderRadius: radius.full,
  },
});
