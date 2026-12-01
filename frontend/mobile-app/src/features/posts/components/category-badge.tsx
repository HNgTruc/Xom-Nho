import type { CategoryRef } from "@xom-nho/api";
import { StyleSheet, Text, View } from "react-native";
import { categoryBadgeColors, font, radius, space, text } from "@/theme";
import { useTheme } from "@/theme/use-theme";

/** Badge danh mục (MASTER 2.2): nền và chữ theo khóa màu của danh mục, luôn có tên bằng chữ. */
export function CategoryBadge({ category }: { category: CategoryRef }) {
  const { scheme } = useTheme();
  const tone = categoryBadgeColors(category.color, scheme);

  return (
    <View style={[styles.badge, { backgroundColor: tone.bg }]}>
      <Text numberOfLines={1} style={[text.sm, font.semibold, { color: tone.fg }]}>
        {category.name}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: "flex-start",
    flexShrink: 1,
    minHeight: 28,
    justifyContent: "center",
    paddingHorizontal: space[3],
    borderRadius: radius.full,
  },
});
