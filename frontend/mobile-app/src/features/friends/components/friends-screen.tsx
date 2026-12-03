import {
  FRIEND_ACTION_DONE,
  FRIEND_MESSAGES,
  type FriendAction,
  type UserSummary,
} from "@xom-nho/api";
import { UserMinus, Users } from "lucide-react-native";
import { type ReactElement, useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  type ListRenderItem,
  RefreshControl,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ActionSheet } from "@/components/action-sheet";
import { BackButton } from "@/components/back-button";
import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { GlassPanel } from "@/components/glass";
import { LoadMoreFooter } from "@/components/load-more-footer";
import { SegmentedTabs } from "@/components/segmented-tabs";
import { font, layout, space, text } from "@/theme";
import { useTheme } from "@/theme/use-theme";
import {
  type FriendListItem,
  FRIENDS_TABS,
  type FriendsTab,
  useFriendList,
} from "../api/use-friend-list";
import { useFriendAction } from "../hooks/use-friend-action";
import { confirmFriendAction } from "../lib/friend-actions";
import { FriendRow } from "./friend-row";

const numberFormat = new Intl.NumberFormat("vi-VN");

const TAB_LABELS: Record<FriendsTab, string> = {
  friends: FRIEND_MESSAGES.TAB_FRIENDS,
  incoming: FRIEND_MESSAGES.TAB_INCOMING,
  outgoing: FRIEND_MESSAGES.TAB_OUTGOING,
};

const TAB_EMPTY: Record<FriendsTab, string> = {
  friends: FRIEND_MESSAGES.FRIENDS_EMPTY,
  incoming: FRIEND_MESSAGES.INCOMING_EMPTY,
  outgoing: FRIEND_MESSAGES.OUTGOING_EMPTY,
};

/** Ô của thanh tab: tối đa 116, co lại cho vừa ba ô trên máy hẹp (viền 1 và đệm 3 mỗi bên). */
const MAX_TAB_WIDTH = 116;
const TAB_BAR_CHROME = 8;

const keyExtractor = (item: FriendListItem) => item.id;

/**
 * Màn Bạn bè (`ban-be`, docs/tinh-nang.md mục 1.5, như trang `/ban-be` của web; mở từ nút "…" ở tab Cá nhân, chốt
 * 2026-12-03): nút quay lại, tấm tiêu đề, thanh tab Bạn bè / Lời mời / Đã gửi kèm số người (viên trượt), rồi danh
 * sách 20 người một lần, cuộn vô hạn, kéo để làm mới. Đủ trạng thái đang tải, lỗi, trống.
 *
 * Bấm nút trên một dòng: dòng giữ nguyên chỗ, nút thay bằng câu kết quả; hai tab kia tải lại ngay (chấp nhận thì
 * người đó sang tab Bạn bè), tab đang xem tải lại khi đổi tab hay kéo để làm mới. Danh sách Đã chặn nằm ở Cài đặt.
 */
export function FriendsScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [tab, setTab] = useState<FriendsTab>("friends");
  const friendsList = useFriendList("friends");
  const incomingList = useFriendList("incoming");
  const outgoingList = useFriendList("outgoing");
  const lists: Record<FriendsTab, ReturnType<typeof useFriendList>> = {
    friends: friendsList,
    incoming: incomingList,
    outgoing: outgoingList,
  };
  const list = lists[tab];
  const friend = useFriendAction({ keep: tab });
  /** Câu kết quả theo id người, của tab đang xem */
  const [done, setDone] = useState<Record<string, string>>({});
  const [sheetUser, setSheetUser] = useState<UserSummary | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [refreshing, setRefreshing] = useState(false);

  const cellWidth = Math.min(
    MAX_TAB_WIDTH,
    Math.floor((width - layout.gutter.phone * 2 - TAB_BAR_CHROME) / FRIENDS_TABS.length),
  );

  const changeTab = useCallback(
    (next: FriendsTab) => {
      const byTab = { friends: friendsList, incoming: incomingList, outgoing: outgoingList };
      // Tab vừa rời có dòng đã bấm: tải lại ngầm để lần sau mở là danh sách mới
      if (Object.keys(done).length > 0) void byTab[tab].refetch();
      if (byTab[next].isStale) void byTab[next].refetch();
      setDone({});
      setNow(new Date());
      setTab(next);
    },
    [done, tab, friendsList, incomingList, outgoingList],
  );

  const refresh = useCallback(async () => {
    setRefreshing(true);
    setNow(new Date());
    await Promise.all([
      friendsList.refetch(),
      incomingList.refetch(),
      outgoingList.refetch(),
    ]).catch(() => {});
    setDone({});
    setRefreshing(false);
  }, [friendsList, incomingList, outgoingList]);

  const { run, pending, error } = friend;
  const onAction = useCallback(
    (action: FriendAction, item: FriendListItem) => {
      void run(action, item.user).then((ok) => {
        if (ok) setDone((current) => ({ ...current, [item.id]: FRIEND_ACTION_DONE[action] }));
      });
    },
    [run],
  );
  const onMore = useCallback((item: FriendListItem) => setSheetUser(item.user), [setSheetUser]);

  const loadMore = () => {
    if (list.hasNextPage && !list.isFetchingNextPage && !list.isFetchNextPageError) {
      void list.fetchNextPage();
    }
  };

  const renderItem: ListRenderItem<FriendListItem> = ({ item }) => (
    <FriendRow
      item={item}
      tab={tab}
      now={now}
      done={done[item.id]}
      pendingAction={pending?.userId === item.id ? pending.action : null}
      busy={pending !== null}
      error={error?.userId === item.id ? error.text : null}
      onAction={onAction}
      onMore={onMore}
    />
  );

  const tabs = FRIENDS_TABS.map((key) => {
    const total = lists[key].total;
    return {
      value: key,
      label:
        total === undefined ? TAB_LABELS[key] : `${TAB_LABELS[key]} ${numberFormat.format(total)}`,
    };
  });

  const header = (
    <View style={styles.header}>
      <View style={styles.topBar}>
        <BackButton />
      </View>
      <GlassPanel style={styles.titlePanel}>
        <Text
          accessibilityRole="header"
          style={[text["2xl"], font.bold, { color: colors.foreground }]}
        >
          {FRIEND_MESSAGES.PAGE_TITLE}
        </Text>
        <Text style={[text.base, { color: colors.mutedForeground }]}>
          {FRIEND_MESSAGES.PAGE_DESCRIPTION}
        </Text>
      </GlassPanel>
      <SegmentedTabs
        options={tabs}
        value={tab}
        onChange={changeTab}
        cellWidth={cellWidth}
        accessibilityLabel="Danh sách bạn bè"
      />
    </View>
  );

  let empty: ReactElement;
  if (list.isPending) {
    empty = (
      <GlassPanel style={styles.loading}>
        <ActivityIndicator color={colors.primary} accessibilityLabel="Đang tải danh sách" />
      </GlassPanel>
    );
  } else if (list.isError) {
    empty = (
      <ErrorState
        message={FRIEND_MESSAGES.LOAD_ERROR}
        onRetry={() => void list.refetch()}
        retrying={list.isFetching}
      />
    );
  } else {
    empty = (
      <EmptyState
        icon={<Users size={22} color={colors.accentForeground} strokeWidth={2} />}
        title={TAB_EMPTY[tab]}
      />
    );
  }

  return (
    <View style={styles.screen}>
      <FlatList
        data={list.items}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        extraData={done}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        ListFooterComponent={
          <LoadMoreFooter
            loading={list.isFetchingNextPage}
            failed={list.isFetchNextPageError}
            onRetry={() => void list.fetchNextPage()}
          />
        }
        ItemSeparatorComponent={Separator}
        onEndReached={loadMore}
        onEndReachedThreshold={0.6}
        contentContainerStyle={[
          styles.padded,
          { paddingTop: insets.top + space[2], paddingBottom: insets.bottom + space[6] },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void refresh()}
            tintColor={colors.primary}
            colors={[colors.primary]}
            progressViewOffset={insets.top}
          />
        }
      />

      <ActionSheet
        visible={sheetUser !== null}
        title={sheetUser?.name}
        onClose={() => setSheetUser(null)}
        actions={[
          {
            label: FRIEND_MESSAGES.UNFRIEND,
            destructive: true,
            icon: <UserMinus size={20} color={colors.destructive} strokeWidth={2} />,
            onPress: () => {
              const user = sheetUser;
              if (!user) return;
              confirmFriendAction("unfriend", user.name, () =>
                onAction("unfriend", { id: user.id, user, at: "" }),
              );
            },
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
  padded: { paddingHorizontal: layout.gutter.phone },
  header: { gap: space[3], marginBottom: space[3] },
  topBar: { flexDirection: "row" },
  titlePanel: { padding: space[4], gap: space[1] },
  loading: { minHeight: 160, alignItems: "center", justifyContent: "center" },
  separator: { height: space[3] },
});
