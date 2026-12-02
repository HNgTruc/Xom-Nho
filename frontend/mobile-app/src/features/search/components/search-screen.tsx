import { type PostListItem, SEARCH_MESSAGES, searchEmptyMessage } from "@xom-nho/api";
import { useFocusEffect, useIsFocused } from "expo-router";
import { Search, SearchX } from "lucide-react-native";
import { type ReactElement, useCallback, useEffect, useRef, useState } from "react";
import {
  FlatList,
  Keyboard,
  type ListRenderItem,
  RefreshControl,
  StyleSheet,
  Text,
  type TextInputInstance,
  View,
} from "react-native";
import { AppButton } from "@/components/app-button";
import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { GlassPanel } from "@/components/glass";
import { LoadMoreFooter } from "@/components/load-more-footer";
import { useTabChrome } from "@/components/tab-chrome";
import { TabHeader } from "@/components/tab-header";
import { useTabContentInsets } from "@/components/tab-screen";
import { useMe } from "@/features/auth";
import { useCategories } from "@/features/posts/api/use-categories";
import { PostCard } from "@/features/posts/components/post-card";
import { PostCardSkeleton } from "@/features/posts/components/post-card-skeleton";
import { font, layout, space, text } from "@/theme";
import { useTheme } from "@/theme/use-theme";
import { useSearch } from "../api/use-search";
import { normalizeSearchTerm, SEARCH_DEBOUNCE_MS } from "../lib/search-term";
import { CategoryFilter } from "./category-filter";
import { SearchField } from "./search-field";

const SKELETON_COUNT = 2;
const numberFormat = new Intl.NumberFormat("vi-VN");
const keyExtractor = (post: PostListItem) => post.id;

/**
 * Tab Tìm kiếm (docs/tinh-nang.md mục 2.5; bản demo "Tìm kiếm"; chốt 2026-12-02):
 * - Ô tìm thay viên logo trong header, co lại theo cuộn như header các tab khác. Mở tab khi ô trống thì tự bật
 *   bàn phím. Gõ tới đâu tìm tới đó (ngừng gõ 0,4 giây), nút Tìm trên bàn phím tìm ngay và hạ bàn phím.
 * - Có từ khóa: tấm đầu "Tìm kiếm / “từ khóa” / N bài", thanh lọc danh mục cuộn ngang, kết quả bằng thẻ bài như
 *   Trang chủ, cuộn vô hạn 10 bài một lần, kéo để làm mới. Đang tìm từ khóa mới thì kết quả cũ mờ đi.
 * - Đủ trạng thái: chưa gõ (câu nhắc như web), đang tải (khung chờ), lỗi (Thử lại), "Tìm không ra".
 * Chuyển tab vẫn giữ từ khóa và kết quả.
 */
export function SearchScreen() {
  const { colors } = useTheme();
  const { me } = useMe();
  const chrome = useTabChrome();
  const insets = useTabContentInsets();
  const focused = useIsFocused();
  const categories = useCategories();
  const [input, setInput] = useState("");
  const [term, setTerm] = useState("");
  const [category, setCategory] = useState<string | undefined>();
  const search = useSearch(term, category);
  const [now, setNow] = useState(() => new Date());
  const [refreshing, setRefreshing] = useState(false);
  const inputRef = useRef<TextInputInstance>(null);
  const list = useRef<FlatList<PostListItem>>(null);
  // Chữ đang có trong ô, cho các hàm chạy ngoài lúc vẽ (mở tab, nút Tìm)
  const inputValue = useRef(input);
  useEffect(() => {
    inputValue.current = input;
  }, [input]);

  // Gõ tới đâu tìm tới đó: ngừng gõ một lúc mới tìm; xóa hết chữ thì về câu nhắc ngay
  useEffect(() => {
    const next = normalizeSearchTerm(input);
    const timer = setTimeout(() => setTerm(next), next ? SEARCH_DEBOUNCE_MS : 0);
    return () => clearTimeout(timer);
  }, [input]);

  // Từ khóa hay danh mục mới: về đầu danh sách
  useEffect(() => {
    list.current?.scrollToOffset({ offset: 0, animated: false });
  }, [term, category]);

  // Mở tab: hiện đủ header, thanh tab; ô đang trống thì bật bàn phím (chờ màn hiện xong để không giật)
  useFocusEffect(
    useCallback(() => {
      chrome.expand();
      if (inputValue.current) return;
      const timer = setTimeout(() => inputRef.current?.focus(), 250);
      return () => clearTimeout(timer);
    }, [chrome]),
  );

  const submit = useCallback(() => {
    setTerm(normalizeSearchTerm(inputValue.current));
    Keyboard.dismiss();
  }, []);

  const clear = useCallback(() => {
    setInput("");
    setTerm("");
    inputRef.current?.focus();
  }, []);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    setNow(new Date());
    chrome.expand();
    await search.refetch().catch(() => {});
    setRefreshing(false);
  }, [chrome, search]);

  const loadMore = useCallback(() => {
    if (term && search.hasNextPage && !search.isFetchingNextPage && !search.isFetchNextPageError) {
      void search.fetchNextPage();
    }
  }, [term, search]);

  const stale = search.isPlaceholderData;
  const renderItem: ListRenderItem<PostListItem> = useCallback(
    ({ item }) => (
      <View style={stale ? styles.stale : null}>
        <PostCard post={item} now={now} viewerId={me?.id} />
      </View>
    ),
    [me?.id, now, stale],
  );

  // Ô trống: không dùng dữ liệu cũ còn giữ lại (`keepPreviousData`)
  const posts = term ? search.posts : [];
  const searching = Boolean(term) && (search.isPending || stale);

  const header = term ? (
    <View style={styles.header}>
      <GlassPanel style={styles.summary}>
        <Text style={[text.sm, font.medium, { color: colors.mutedForeground }]}>
          {SEARCH_MESSAGES.TITLE}
        </Text>
        <Text
          accessibilityRole="header"
          style={[text["2xl"], font.bold, { color: colors.foreground }]}
        >
          “{term}”
        </Text>
        <Text accessibilityLiveRegion="polite" style={[text.sm, { color: colors.mutedForeground }]}>
          {searching ? "Đang tìm…" : `${numberFormat.format(search.total)} bài`}
        </Text>
      </GlassPanel>
      {categories.data && categories.data.length > 0 ? (
        <CategoryFilter categories={categories.data} value={category} onChange={setCategory} />
      ) : null}
    </View>
  ) : undefined;

  let empty: ReactElement;
  if (!term) {
    empty = (
      <EmptyState
        icon={<Search size={22} color={colors.accentForeground} strokeWidth={2} />}
        title={SEARCH_MESSAGES.TITLE}
        body={SEARCH_MESSAGES.PROMPT}
      />
    );
  } else if (search.isPending) {
    empty = (
      <View accessibilityLabel="Đang tìm bài viết" style={styles.list}>
        {Array.from({ length: SKELETON_COUNT }, (_, index) => (
          <PostCardSkeleton key={index} />
        ))}
      </View>
    );
  } else if (search.isError) {
    empty = (
      <ErrorState
        message={SEARCH_MESSAGES.LOAD_ERROR}
        onRetry={() => void search.refetch()}
        retrying={search.isFetching}
      />
    );
  } else {
    // Đang lọc danh mục: nói rõ để người dùng biết từ khóa có thể có bài ở danh mục khác
    const filterName = category
      ? categories.data?.find((item) => item.slug === category)?.name
      : undefined;
    empty = (
      <EmptyState
        icon={<SearchX size={22} color={colors.accentForeground} strokeWidth={2} />}
        title={searchEmptyMessage(term)}
        body={category ? `Bạn đang lọc theo danh mục ${filterName ?? "đã chọn"}.` : undefined}
        action={
          category ? (
            <AppButton
              variant="outline"
              label="Tìm trong tất cả"
              onPress={() => setCategory(undefined)}
            />
          ) : undefined
        }
      />
    );
  }

  return (
    // Tab đang ẩn phải tự ẩn hẳn (nền trong suốt), như `TabScreen`
    <View style={[styles.screen, focused ? null : styles.hidden]}>
      <FlatList
        ref={list}
        data={posts}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        extraData={stale}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        ListFooterComponent={
          <LoadMoreFooter
            loading={search.isFetchingNextPage}
            failed={search.isFetchNextPageError}
            onRetry={() => void search.fetchNextPage()}
          />
        }
        ItemSeparatorComponent={Separator}
        onEndReached={loadMore}
        onEndReachedThreshold={0.6}
        onScroll={chrome.onScroll}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        removeClippedSubviews
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top, paddingBottom: insets.bottom },
        ]}
        refreshControl={
          term ? (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={refresh}
              tintColor={colors.primary}
              colors={[colors.primary]}
              progressViewOffset={insets.top}
            />
          ) : undefined
        }
      />
      <TabHeader>
        <SearchField
          inputRef={inputRef}
          value={input}
          onChangeText={setInput}
          onSubmit={submit}
          onClear={clear}
        />
      </TabHeader>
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
  summary: { padding: space[4], gap: 2 },
  list: { gap: space[3] },
  separator: { height: space[3] },
  stale: { opacity: 0.5 },
});
