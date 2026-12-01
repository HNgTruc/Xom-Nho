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
 * Tấm `glass-bar`: lớp duy nhất làm mờ phía sau (pages/mobile.md: chỉ thanh tab và header, không cho từng thẻ trong
 * danh sách). iOS làm mờ thật bằng `BlurView`; Android vẽ màu kính 85% không làm mờ (làm mờ thật trên Android cần bọc
 * cả màn hình và tốn pin). Bóng nằm ở lớp ngoài, lớp làm mờ cắt bo góc ở lớp trong, để bóng không bị cắt.
 */
export function GlassBar({ children, style, radius = 0 }: GlassProps) {
  const { scheme, glass, translucent } = useTheme();
  const blur = translucent && Platform.OS === "ios";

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
        <View style={[StyleSheet.absoluteFill, { backgroundColor: glass.strong }]} />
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
