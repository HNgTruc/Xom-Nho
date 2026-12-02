import { LIMITS, SEARCH_MESSAGES } from "@xom-nho/api";
import { Search, X } from "lucide-react-native";
import { type Ref, useState } from "react";
import {
  Pressable,
  StyleSheet,
  TextInput,
  type TextInputInstance,
  View,
} from "react-native";
import { radius, space, text } from "@/theme";
import { useTheme } from "@/theme/use-theme";

/**
 * Ô tìm viên thuốc trong header của tab Tìm kiếm (bản demo "Tìm kiếm", chốt 2026-12-02): kính lúp bên trái, nút xóa ✕
 * 44 bên phải khi có chữ, cao 44, viền `input` (viền `ring` 2 khi đang gõ), nền `card`. Nút Tìm trên bàn phím gọi
 * `onSubmit` (tìm ngay, hạ bàn phím).
 */
export function SearchField({
  value,
  onChangeText,
  onSubmit,
  onClear,
  inputRef,
}: {
  value: string;
  onChangeText: (value: string) => void;
  onSubmit: () => void;
  onClear: () => void;
  inputRef?: Ref<TextInputInstance>;
}) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);

  return (
    <View
      style={[
        styles.box,
        {
          backgroundColor: colors.card,
          borderColor: focused ? colors.ring : colors.input,
          borderWidth: focused ? 2 : 1,
        },
      ]}
    >
      <Search size={18} color={colors.mutedForeground} strokeWidth={2} />
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={onChangeText}
        onSubmitEditing={onSubmit}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={SEARCH_MESSAGES.PLACEHOLDER}
        placeholderTextColor={colors.mutedForeground}
        accessibilityLabel={SEARCH_MESSAGES.INPUT_LABEL}
        accessibilityHint="Có dấu hay không dấu đều được"
        returnKeyType="search"
        enterKeyHint="search"
        inputMode="search"
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={LIMITS.SEARCH_QUERY_MAX}
        style={[styles.input, text.base, { color: colors.foreground }]}
      />
      {value ? (
        <Pressable
          onPress={onClear}
          accessibilityRole="button"
          accessibilityLabel="Xóa từ khóa"
          style={({ pressed }) => [styles.clear, { opacity: pressed ? 0.7 : 1 }]}
        >
          <X size={18} color={colors.mutedForeground} strokeWidth={2} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 44,
    paddingLeft: space[4],
    borderRadius: radius.full,
    gap: space[2],
  },
  input: { flex: 1, minHeight: 40, paddingVertical: 0, paddingRight: space[4] },
  clear: {
    width: 44,
    height: 44,
    marginVertical: -2,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.full,
  },
});
