import type { BottomTabBarProps } from "expo-router/js-tabs";
import { useEffect, useRef, useState } from "react";
import { Animated, Easing, Keyboard, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAccessibilityPrefs } from "@/lib/accessibility-prefs";
import { font, motion, radius, text } from "@/theme";
import { useTheme } from "@/theme/use-theme";
import { GlassBar } from "./glass";
import { TAB_BAR, tabBarBottom } from "./tab-bar-layout";
import { useTabChrome } from "./tab-chrome";

const ICON_SIZE = 22;
const SLIDE_MS = 320;
const POP_MS = 460;
const glide = Easing.bezier(
  motion.easing.bezier[0],
  motion.easing.bezier[1],
  motion.easing.bezier[2],
  motion.easing.bezier[3],
);

/**
 * Thanh tab nổi (pages/mobile.md, "Điều hướng", chốt 2026-11-13): viên `glass-bar` cách hai mép 12, cách đáy 20,
 * cao 64. Tab đang chọn là viên `glass-primary` trượt phủ cả ô; chạm xuống tab nào thì viên trượt sang đó ngay
 * (320ms) rồi mới chuyển màn; vào màn thì viên nảy nhẹ (0.72 → 1.04 → 1, 460ms). Cuộn xuống thì thanh co còn 86%,
 * nhãn mờ hẳn (vẫn đọc được bằng trình đọc màn hình). Bật "Giảm chuyển động" thì đổi ngay, không trượt, không nảy.
 */
export function FloatingTabBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const { colors, glass } = useTheme();
  const { reduceMotion } = useAccessibilityPrefs();
  const insets = useSafeAreaInsets();
  const { collapse } = useTabChrome();

  const [width, setWidth] = useState(0);
  const [pressing, setPressing] = useState(-1);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const target = pressing >= 0 ? pressing : state.index;
  const count = state.routes.length;
  // Bề ngang một ô: trừ viền 1 hai bên và đệm 6 hai bên
  const tabWidth = width > 0 ? (width - 2 - TAB_BAR.padding * 2) / count : 0;

  const [slide] = useState(() => new Animated.Value(0));
  const [pop] = useState(() => new Animated.Value(1));
  const placed = useRef(false);

  // Viên chọn trượt tới ô đang nhắm (lúc chạm xuống, hay khi đổi tab bằng cách khác)
  useEffect(() => {
    if (tabWidth === 0) return;
    const x = target * tabWidth;
    if (!placed.current || reduceMotion) {
      placed.current = true;
      slide.setValue(x);
      return;
    }
    const animation = Animated.timing(slide, {
      toValue: x,
      duration: SLIDE_MS,
      easing: glide,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [reduceMotion, slide, tabWidth, target]);

  // Vào màn mới: viên nảy nhẹ
  useEffect(() => {
    if (reduceMotion) {
      pop.setValue(1);
      return;
    }
    pop.setValue(0.72);
    const animation = Animated.sequence([
      Animated.timing(pop, {
        toValue: 1.04,
        duration: POP_MS * 0.6,
        easing: glide,
        useNativeDriver: true,
      }),
      Animated.timing(pop, {
        toValue: 1,
        duration: POP_MS * 0.4,
        easing: glide,
        useNativeDriver: true,
      }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [pop, reduceMotion, state.index]);

  // Bàn phím mở (ô viết bài, ô tìm) thì ẩn thanh tab, để không đè lên ô đang gõ
  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", () => setKeyboardOpen(true));
    const hide = Keyboard.addListener("keyboardDidHide", () => setKeyboardOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  if (keyboardOpen) return null;

  const barScale = collapse.interpolate({ inputRange: [0, 1], outputRange: [1, 0.86] });
  const barShift = collapse.interpolate({ inputRange: [0, 1], outputRange: [0, 4] });
  const iconShift = collapse.interpolate({ inputRange: [0, 1], outputRange: [0, 9] });
  const labelShift = collapse.interpolate({ inputRange: [0, 1], outputRange: [0, 4] });
  const labelOpacity = collapse.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });

  return (
    <Animated.View
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={[
        styles.wrap,
        {
          bottom: tabBarBottom(insets),
          transformOrigin: "50% 100%",
          transform: [{ translateY: barShift }, { scale: barScale }],
        },
      ]}
    >
      <GlassBar radius={radius.full} overContent style={styles.bar}>
        {tabWidth > 0 ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.indicator,
              { width: tabWidth, transform: [{ translateX: slide }, { scale: pop }] },
            ]}
          >
            <View style={[styles.pill, { backgroundColor: glass.primary }]} />
          </Animated.View>
        ) : null}

        <View accessibilityRole="tablist" style={styles.row}>
          {state.routes.map((route, index) => {
            const { options } = descriptors[route.key]!;
            const label = options.title ?? route.name;
            const focused = index === state.index;
            const highlighted = index === target;
            const color = highlighted ? colors.primaryForeground : colors.mutedForeground;

            return (
              <Pressable
                key={route.key}
                accessibilityRole="tab"
                accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
                accessibilityState={{ selected: focused }}
                onPressIn={() => setPressing(index)}
                onPressOut={() => setPressing(-1)}
                onPress={() => {
                  const event = emitter.emit({
                    type: "tabPress",
                    target: route.key,
                    canPreventDefault: true,
                  });
                  if (!focused && !event.defaultPrevented) navigateToTab(route.key);
                }}
                onLongPress={() => emitter.emit({ type: "tabLongPress", target: route.key })}
                style={styles.tab}
              >
                <Animated.View style={{ transform: [{ translateY: iconShift }] }}>
                  {options.tabBarIcon?.({ focused, color, size: ICON_SIZE })}
                </Animated.View>
                <Animated.Text
                  numberOfLines={1}
                  maxFontSizeMultiplier={1.3}
                  style={[
                    text.xs,
                    font.semibold,
                    { color, opacity: labelOpacity, transform: [{ translateY: labelShift }] },
                  ]}
                >
                  {label}
                </Animated.Text>
              </Pressable>
            );
          })}
        </View>
      </GlassBar>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "absolute", left: TAB_BAR.side, right: TAB_BAR.side, height: TAB_BAR.height },
  bar: { flex: 1, padding: TAB_BAR.padding },
  indicator: {
    position: "absolute",
    top: TAB_BAR.padding,
    bottom: TAB_BAR.padding,
    left: TAB_BAR.padding,
  },
  pill: { flex: 1, borderRadius: radius.full },
  row: { flex: 1, flexDirection: "row" },
  tab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    borderRadius: radius.full,
  },
});
