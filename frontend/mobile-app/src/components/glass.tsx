import { BlurView } from "expo-blur";
import type { ReactNode } from "react";
import { Platform, type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";
import { radius as radii } from "@/theme";
import { useTheme } from "@/theme/use-theme";

type GlassProps = {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Bo góc (phải truyền riêng: lớp làm mờ bên trong cắt theo bo góc này) */
  radius?: number;
};

/** Độ mờ của `BlurView` cho gần với `blur(10px)` của web (MASTER 2.4, `glass-bar`). */
const BAR_BLUR_INTENSITY = 40;

/**
 * Tấm `glass-bar`: lớp duy nhất làm mờ phía sau (pages/mobile.md: chỉ thanh tab, header, form đăng nhập; không cho
 * từng thẻ trong danh sách). iOS làm mờ thật bằng `BlurView` dưới lớp màu 85%. Android (và bản web) không làm mờ
 * (làm mờ thật trên Android cần bọc cả màn hình, tốn pin):
 * - `overContent` (header, thanh tab trôi trên danh sách cuộn): nền `card` đặc, như dự phòng của MASTER 2.4 khi
 *   không có làm mờ; không thì chữ của thẻ bài lộ qua lớp 85%, chồng lên logo, nhãn tab.
 * - Còn lại (form nằm yên trên ảnh nền): giữ màu kính 85%.
 * Bóng nằm ở lớp ngoài, lớp làm mờ cắt bo góc ở lớp trong, để bóng không bị cắt.
 */
export function GlassBar({
  children,
  style,
  radius = 0,
  overContent = false,
}: GlassProps & { overContent?: boolean }) {
  const { scheme, colors, glass, translucent } = useTheme();
  const blur = translucent && Platform.OS === "ios";
  const fill = blur || !overContent ? glass.strong : colors.card;

  return (
    <View
      style={[
        { borderRadius: radius, borderWidth: 1, borderColor: glass.border },
        translucent ? { boxShadow: glass.shadowHover } : null,
        style,
      ]}
    >
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: "hidden" }]}
      >
        {blur ? (
          <BlurView intensity={BAR_BLUR_INTENSITY} tint={scheme} style={StyleSheet.absoluteFill} />
        ) : null}
        <View style={[StyleSheet.absoluteFill, { backgroundColor: fill }]} />
      </View>
      {children}
    </View>
  );
}

/**
 * Tấm kính trong khung (MASTER 2.4): `surface` cho thẻ, đầu trang; `strong` cho chỗ đọc lâu, form. Chỉ là màu
 * trong suốt trên ảnh nền đã mờ sẵn, không làm mờ thêm. Mặc định bo `radius-xl` (20).
 */
export function GlassPanel({
  children,
  style,
  radius = radii.xl,
  strength = "surface",
}: GlassProps & { strength?: "surface" | "strong" }) {
  const { glass, translucent } = useTheme();

  return (
    <View
      style={[
        {
          borderRadius: radius,
          borderWidth: 1,
          borderColor: glass.border,
          backgroundColor: strength === "strong" ? glass.strong : glass.surface,
        },
        translucent ? { boxShadow: glass.shadow } : null,
        style,
      ]}
    >
      {children}
    </View>
  );
}
