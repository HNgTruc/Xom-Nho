import { type Category, COMPOSER_MESSAGES } from "@xom-nho/api";
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { CategoryIcon } from "@/components/category-icon";
import { categoryBadgeColors, font, radius, space, text } from "@/theme";
import { useTheme } from "@/theme/use-theme";
import { EDITOR_TEXT } from "../lib/editor-text";

/**
 * Chọn danh mục bằng hàng chip (chốt 2026-12-02, theo bản demo "Viết bài"): mỗi danh mục một viên cao 44 có biểu
 * tượng và tên, xuống dòng khi hết chỗ. Viên đang chọn tô màu badge của danh mục (MASTER 2.2) kèm viền 2 cùng màu
 * chữ, viên khác là `glass-button`. Trình đọc màn hình đọc như nhóm nút chọn một.
 */
export function CategoryPicker({
  categories,
  value,
  onChange,
  error,
  isPending,
  isError,
  onRetry,
}: {
  categories: Category[] | undefined;
  value: string;
  onChange: (slug: string) => void;
  error?: string;
  isPending: boolean;
  isError: boolean;
  onRetry: () => void;
}) {
  const { colors, glass, scheme } = useTheme();

  return (
    <View style={styles.block}>
      <Text style={[text.sm, font.medium, { color: colors.foreground }]}>
        {COMPOSER_MESSAGES.CATEGORY_LABEL}
      </Text>

      {isPending ? (
        <ActivityIndicator
          color={colors.primary}
          accessibilityLabel="Đang tải danh mục"
          style={styles.loading}
        />
      ) : isError ? (
        <View style={styles.errorRow}>
          <Text style={[text.sm, { color: colors.destructive }]}>
            {EDITOR_TEXT.CATEGORIES_FAILED}
          </Text>
          <Pressable
            onPress={onRetry}
            accessibilityRole="button"
            hitSlop={8}
            style={({ pressed }) => [styles.retry, { opacity: pressed ? 0.7 : 1 }]}
          >
            <Text style={[text.sm, font.semibold, { color: colors.link }]}>
              {EDITOR_TEXT.RETRY}
            </Text>
          </Pressable>
        </View>
      ) : (
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel={COMPOSER_MESSAGES.CATEGORY_LABEL}
          style={styles.chips}
        >
          {(categories ?? []).map((category) => {
            const selected = category.slug === value;
            const tone = categoryBadgeColors(category.color, scheme);
            const fg = selected ? tone.fg : colors.foreground;
            return (
              <Pressable
                key={category.id}
                onPress={() => onChange(category.slug)}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                accessibilityLabel={category.name}
                android_ripple={{ color: colors.muted }}
                style={({ pressed }) => [
                  styles.chip,
                  selected
                    ? { backgroundColor: tone.bg, borderColor: tone.fg }
                    : { backgroundColor: glass.button, borderColor: glass.borderHover },
                  { opacity: pressed && Platform.OS === "ios" ? 0.7 : 1 },
                ]}
              >
                {category.icon ? (
                  <CategoryIcon icon={category.icon} color={fg} />
                ) : (
                  <View style={[styles.dot, { backgroundColor: tone.fg }]} />
                )}
                <Text style={[text.sm, font.semibold, { color: fg }]}>{category.name}</Text>
              </Pressable>
            );
          })}
        </View>
      )}

      {error ? (
        <Text accessibilityLiveRegion="polite" style={[text.sm, { color: colors.destructive }]}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: space[2] },
  loading: { alignSelf: "flex-start", minHeight: 44 },
  errorRow: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", columnGap: space[3] },
  retry: { minHeight: 44, justifyContent: "center" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: space[2] },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 44,
    paddingLeft: space[3],
    paddingRight: space[4],
    borderRadius: radius.full,
    borderWidth: 2,
    overflow: "hidden",
  },
  dot: { width: 8, height: 8, borderRadius: radius.full },
});
