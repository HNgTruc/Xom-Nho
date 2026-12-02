import { type Category, SEARCH_MESSAGES } from "@xom-nho/api";
import { Platform, Pressable, ScrollView, StyleSheet, Text } from "react-native";
import { font, radius, space, text } from "@/theme";
import { useTheme } from "@/theme/use-theme";

/**
 * Lọc kết quả tìm theo danh mục (pages/mobile.md, "Điều hướng"): thanh viên `glass-button` cuộn ngang, "Tất cả" rồi
 * từng danh mục; chip đang chọn `glass-primary`, đổi màu tức thì, không có viên trượt (chip dài ngắn khác nhau).
 * Mỗi chip cao 44. Trình đọc màn hình đọc như nhóm nút chọn một.
 */
export function CategoryFilter({
  categories,
  value,
  onChange,
}: {
  categories: Category[];
  value: string | undefined;
  onChange: (slug: string | undefined) => void;
}) {
  const { colors, glass } = useTheme();
  const items = [
    { slug: undefined, name: SEARCH_MESSAGES.ALL_CATEGORIES },
    ...categories.map((category) => ({ slug: category.slug, name: category.name })),
  ];

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityRole="radiogroup"
      accessibilityLabel="Lọc theo danh mục"
      style={[styles.bar, { backgroundColor: glass.button, borderColor: glass.borderHover }]}
      contentContainerStyle={styles.content}
    >
      {items.map((item) => {
        const selected = item.slug === value;
        return (
          <Pressable
            key={item.slug ?? "all"}
            onPress={() => onChange(item.slug)}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            accessibilityLabel={item.name}
            android_ripple={{ color: colors.muted }}
            style={({ pressed }) => [
              styles.chip,
              selected ? { backgroundColor: glass.primary } : null,
              { opacity: pressed && Platform.OS === "ios" ? 0.7 : 1 },
            ]}
          >
            <Text
              style={[
                text.sm,
                font.semibold,
                { color: selected ? colors.primaryForeground : colors.foreground },
              ]}
            >
              {item.name}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  bar: { flexGrow: 0, borderWidth: 1, borderRadius: radius.full },
  content: { padding: 3, gap: space[1] },
  chip: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: space[4],
    borderRadius: radius.full,
    overflow: "hidden",
  },
});
