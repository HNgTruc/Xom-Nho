import { type ReactNode, useRef } from "react";
import { Modal, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAccessibilityPrefs } from "@/lib/accessibility-prefs";
import { font, radius, sheetOverlay, space, text } from "@/theme";
import { useTheme } from "@/theme/use-theme";
import { GlassBar } from "./glass";

export interface SheetAction {
  label: string;
  icon?: ReactNode;
  destructive?: boolean;
  onPress: () => void;
}

/**
 * Bảng chọn trượt từ đáy lên (menu "…"): các mục cao 52, mục nguy hiểm màu `destructive`, mục "Hủy" ở cuối. Bấm ra
 * ngoài, nút Back của Android cũng đóng. Hành động của mục chạy sau khi bảng đã đóng. Lớp phủ đen 50% / 60% (pages/mobile.md). Giảm chuyển động: hiện ngay.
 */
export function ActionSheet({
  visible,
  title,
  actions,
  onClose,
}: {
  visible: boolean;
  title?: string;
  actions: SheetAction[];
  onClose: () => void;
}) {
  const { colors, scheme } = useTheme();
  const { reduceMotion } = useAccessibilityPrefs();
  const insets = useSafeAreaInsets();
  // Hành động chạy sau khi bảng đóng hẳn: iOS nuốt mất hộp hỏi lại (Alert) mở lúc Modal đang đóng
  const pending = useRef<(() => void) | null>(null);
  const runPending = () => {
    const action = pending.current;
    pending.current = null;
    action?.();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType={reduceMotion ? "none" : "slide"}
      onRequestClose={onClose}
      onDismiss={Platform.OS === "ios" ? runPending : undefined}
      statusBarTranslucent
    >
      <Pressable
        accessibilityLabel="Đóng"
        onPress={onClose}
        style={[StyleSheet.absoluteFill, { backgroundColor: sheetOverlay[scheme] }]}
      />
      <View
        style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, space[3]) }]}
        pointerEvents="box-none"
      >
        <GlassBar overContent radius={radius["2xl"]} style={styles.sheet}>
          {title ? (
            <Text style={[text.sm, font.semibold, styles.title, { color: colors.mutedForeground }]}>
              {title}
            </Text>
          ) : null}
          {[...actions, { label: "Hủy", onPress: onClose } as SheetAction].map((action) => (
            <Pressable
              key={action.label}
              onPress={() => {
                if (action.onPress !== onClose) pending.current = action.onPress;
                onClose();
                if (Platform.OS !== "ios") setTimeout(runPending, 0);
              }}
              accessibilityRole="button"
              android_ripple={{ color: colors.muted }}
              style={({ pressed }) => [
                styles.item,
                { opacity: pressed && Platform.OS === "ios" ? 0.7 : 1 },
              ]}
            >
              {action.icon}
              <Text
                style={[
                  text.base,
                  font.semibold,
                  { color: action.destructive ? colors.destructive : colors.foreground },
                ]}
              >
                {action.label}
              </Text>
            </Pressable>
          ))}
        </GlassBar>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, justifyContent: "flex-end", paddingHorizontal: space[3] },
  sheet: { paddingVertical: space[2], overflow: "hidden" },
  title: { paddingHorizontal: space[4], paddingVertical: space[2] },
  item: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    gap: space[3],
    paddingHorizontal: space[4],
  },
});
