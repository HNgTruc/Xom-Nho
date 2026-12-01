import { initials } from "@xom-nho/api";
import { Image } from "expo-image";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useMediaSource } from "@/hooks/use-media-source";
import { font, radius } from "@/theme";
import { useTheme } from "@/theme/use-theme";

/**
 * Ảnh đại diện tròn. Chưa có ảnh (hay ảnh lỗi) thì hiện chữ cái đầu. Nền chữ cái: của chính mình là `accent`, người
 * khác `muted` (pages/mobile.md, quyết định từ bản demo): không tô bằng màu danh mục. Chữ cái nhỏ nhất 12.
 * Luôn là hình trang trí: tên người đi kèm bằng chữ bên cạnh.
 */
export function Avatar({
  user,
  size = 32,
  self = false,
}: {
  user: { name: string; avatarId: string | null; image: string | null };
  size?: number;
  /** Ảnh của người đang xem */
  self?: boolean;
}) {
  const { colors } = useTheme();
  const source = useMediaSource().avatar(user);
  const [failed, setFailed] = useState(false);
  const box = { width: size, height: size, borderRadius: radius.full };

  if (source && !failed) {
    return (
      <Image
        source={source}
        accessible={false}
        contentFit="cover"
        onError={() => setFailed(true)}
        style={[box, { backgroundColor: colors.muted }]}
      />
    );
  }

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[box, styles.fallback, { backgroundColor: self ? colors.accent : colors.muted }]}
    >
      <Text
        allowFontScaling={false}
        style={[
          font.bold,
          {
            fontSize: Math.max(12, Math.round(size * 0.42)),
            color: self ? colors.accentForeground : colors.foreground,
          },
        ]}
      >
        {initials(user.name)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: { alignItems: "center", justifyContent: "center" },
});
