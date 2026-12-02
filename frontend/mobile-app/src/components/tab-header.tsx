import type { ReactNode } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { font, layout, radius, space, text } from "@/theme";
import { useTheme } from "@/theme/use-theme";
import { GlassBar } from "./glass";
import { LogoMark } from "./logo-mark";
import { TAB_HEADER_HEIGHT } from "./tab-bar-layout";
import { useTabChrome } from "./tab-chrome";

/**
 * Header của các tab: thanh `glass-bar` dính trên cùng, viên logo không viền (chốt 2026-12-01). Tin nhắn, Thông báo
 * thêm ở giai đoạn 6b. Cuộn xuống thì trượt lên ẩn hẳn, cuộn lên thì hiện lại (cùng nhịp với thanh tab).
 * `children` thay cho viên logo (tab Tìm kiếm đặt ô tìm ở đây, chốt 2026-12-02).
 */
export function TabHeader({ children }: { children?: ReactNode }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { collapse } = useTabChrome();
  const fullHeight = insets.top + TAB_HEADER_HEIGHT;

  return (
    <Animated.View
      style={[
        styles.wrap,
        {
          height: fullHeight,
          transform: [
            {
              translateY: collapse.interpolate({
                inputRange: [0, 1],
                outputRange: [0, -fullHeight - 1],
              }),
            },
          ],
        },
      ]}
    >
      <GlassBar overContent style={[styles.bar, { paddingTop: insets.top }]}>
        {children ?? (
          <View accessibilityRole="header" accessibilityLabel="Xóm Nhỏ" style={styles.logo}>
            <LogoMark color={colors.foreground} />
            <Text
              maxFontSizeMultiplier={1.4}
              style={[text.lg, font.bold, { color: colors.foreground }]}
            >
              Xóm Nhỏ
            </Text>
          </View>
        )}
      </GlassBar>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "absolute", top: 0, left: 0, right: 0 },
  bar: {
    flex: 1,
    borderTopWidth: 0,
    borderLeftWidth: 0,
    borderRightWidth: 0,
    paddingHorizontal: layout.gutter.phone,
    justifyContent: "center",
  },
  logo: {
    flexDirection: "row",
    alignItems: "center",
    gap: space[2],
    alignSelf: "flex-start",
    minHeight: 44,
    paddingRight: space[3],
    borderRadius: radius.full,
  },
});
