import { useFocusEffect, useIsFocused } from "expo-router";
import { type ReactNode, useCallback } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { layout, space } from "@/theme";
import { TAB_HEADER_HEIGHT, tabContentBottomPadding } from "./tab-bar-layout";
import { useTabChrome } from "./tab-chrome";
import { TabHeader } from "./tab-header";

/**
 * Khung một màn trong tab: nội dung cuộn dưới header kính, chừa chỗ cho header và thanh tab nổi; cuộn thì header,
 * thanh tab co lại. Mở tab thì hiện lại đủ. Danh sách dài (FlatList ở các đợt sau) dùng `useTabContentInsets()` và
 * `useTabChrome().onScroll` với `<TabHeader />` thay cho khung này.
 */
export function TabScreen({ children }: { children: ReactNode }) {
  const { onScroll, expand } = useTabChrome();
  const insets = useTabContentInsets();
  const focused = useIsFocused();

  useFocusEffect(useCallback(() => expand(), [expand]));

  return (
    // Màn trong tab nền trong suốt (để thấy ảnh nền): tab đang ẩn phải tự ẩn hẳn, không thì lộ ra sau tab đang mở
    // (điện thoại tách màn ẩn ra khỏi cây hiển thị, bản web thì không). `display: none` vẫn giữ trạng thái cuộn.
    <View style={[styles.screen, focused ? null : styles.hidden]}>
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
        // iOS: ô đang gõ (form Viết bài) không bị bàn phím che; Android tự co màn khi mở bàn phím
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top, paddingBottom: insets.bottom },
        ]}
      >
        {children}
      </Animated.ScrollView>
      <TabHeader />
    </View>
  );
}

/** Đệm trên (dưới header) và dưới (trên thanh tab) cho nội dung cuộn trong một tab. */
export function useTabContentInsets() {
  const safe = useSafeAreaInsets();
  return {
    top: safe.top + TAB_HEADER_HEIGHT + space[3],
    bottom: tabContentBottomPadding(safe),
  };
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  hidden: { display: "none" },
  // Lề ngang 16 trên điện thoại (pages/mobile.md, "Bố cục"); giữa các tấm 12
  content: { paddingHorizontal: layout.gutter.phone, gap: space[3] },
});
