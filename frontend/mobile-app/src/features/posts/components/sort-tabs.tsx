import { POST_SORT_LABELS, POST_SORT_VALUES, type PostSort } from "@xom-nho/api";
import { useEffect, useState } from "react";
import { Animated, Easing, Pressable, StyleSheet, View } from "react-native";
import { useAccessibilityPrefs } from "@/lib/accessibility-prefs";
import { font, motion, radius, text } from "@/theme";
import { useTheme } from "@/theme/use-theme";

/** Các ô bằng nhau (pages/mobile.md, "Điều hướng"), đủ cho nhãn dài nhất "Nhiều người đọc". */
const CELL_WIDTH = 140;
const PAD = 3;
const glide = Easing.bezier(
  motion.easing.bezier[0],
  motion.easing.bezier[1],
  motion.easing.bezier[2],
  motion.easing.bezier[3],
);

/**
 * Tab "Mới" / "Nhiều người đọc" (chốt 2026-12-01): thanh `glass-button` dạng viên, tab đang chọn là viên
 * `glass-primary` trượt (320ms), như thanh tab dưới. Bật Giảm chuyển động thì viên nhảy ngay sang.
 */
export function SortTabs({
  value,
  onChange,
}: {
  value: PostSort;
  onChange: (sort: PostSort) => void;
}) {
  const { colors, glass } = useTheme();
  const { reduceMotion } = useAccessibilityPrefs();
  const index = Math.max(0, POST_SORT_VALUES.indexOf(value));
  const [slide] = useState(() => new Animated.Value(index * CELL_WIDTH));

  useEffect(() => {
    const x = index * CELL_WIDTH;
    if (reduceMotion) {
      slide.setValue(x);
      return;
    }
    const animation = Animated.timing(slide, {
      toValue: x,
      duration: 320,
      easing: glide,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [index, reduceMotion, slide]);

  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel="Sắp xếp bài viết"
      style={[styles.bar, { backgroundColor: glass.button, borderColor: glass.borderHover }]}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          styles.pill,
          { backgroundColor: glass.primary, transform: [{ translateX: slide }] },
        ]}
      />
      {POST_SORT_VALUES.map((sort) => {
        const active = sort === value;
        return (
          <Pressable
            key={sort}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => {
              if (!active) onChange(sort);
            }}
            style={styles.cell}
          >
            <Animated.Text
              numberOfLines={1}
              style={[
                text.sm,
                font.semibold,
                { color: active ? colors.primaryForeground : colors.foreground },
              ]}
            >
              {POST_SORT_LABELS[sort]}
            </Animated.Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    alignSelf: "flex-start",
    flexDirection: "row",
    padding: PAD,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  pill: {
    position: "absolute",
    top: PAD,
    bottom: PAD,
    left: PAD,
    width: CELL_WIDTH,
    borderRadius: radius.full,
  },
  cell: { width: CELL_WIDTH, minHeight: 44, alignItems: "center", justifyContent: "center" },
});
