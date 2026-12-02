import { useEffect, useState } from "react";
import { Animated, Easing, Pressable, StyleSheet, View } from "react-native";
import { useAccessibilityPrefs } from "@/lib/accessibility-prefs";
import { font, motion, radius, text } from "@/theme";
import { useTheme } from "@/theme/use-theme";

const PAD = 3;
const glide = Easing.bezier(
  motion.easing.bezier[0],
  motion.easing.bezier[1],
  motion.easing.bezier[2],
  motion.easing.bezier[3],
);

/**
 * Thanh chọn dạng viên trong màn hình (pages/mobile.md, "Điều hướng"): thanh `glass-button`, các ô bằng nhau
 * (`cellWidth`), ô đang chọn là viên `glass-primary` trượt (320ms) như thanh tab dưới. Bật Giảm chuyển động thì
 * viên nhảy ngay sang. Dùng cho "Mới / Nhiều người đọc" ở Trang chủ, "Tất cả / Đang ẩn" ở hồ sơ.
 */
export function SegmentedTabs<T extends string>({
  options,
  value,
  onChange,
  cellWidth,
  accessibilityLabel,
}: {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  cellWidth: number;
  accessibilityLabel: string;
}) {
  const { colors, glass } = useTheme();
  const { reduceMotion } = useAccessibilityPrefs();
  const index = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );
  const [slide] = useState(() => new Animated.Value(index * cellWidth));

  useEffect(() => {
    const x = index * cellWidth;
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
  }, [index, cellWidth, reduceMotion, slide]);

  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
      style={[styles.bar, { backgroundColor: glass.button, borderColor: glass.borderHover }]}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          styles.pill,
          {
            width: cellWidth,
            backgroundColor: glass.primary,
            transform: [{ translateX: slide }],
          },
        ]}
      />
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => {
              if (!active) onChange(option.value);
            }}
            style={[styles.cell, { width: cellWidth }]}
          >
            <Animated.Text
              numberOfLines={1}
              style={[
                text.sm,
                font.semibold,
                { color: active ? colors.primaryForeground : colors.foreground },
              ]}
            >
              {option.label}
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
  pill: { position: "absolute", top: PAD, bottom: PAD, left: PAD, borderRadius: radius.full },
  cell: { minHeight: 44, alignItems: "center", justifyContent: "center" },
});
