import { MEDIA_KINDS, type MediaItem } from "@xom-nho/api";
import { Image } from "expo-image";
import { Play } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";
import { useMediaSource } from "@/hooks/use-media-source";
import { font, getColors, mediaOverlay, radius, text } from "@/theme";
import { useTheme } from "@/theme/use-theme";
import { mediaSummary } from "../lib/media-summary";

/** Số ô tối đa trên thẻ bài; còn nữa thì ô cuối ghi "+N" (MASTER mục 7, như web). */
const MAX_TILES = 4;
const GAP = 4;
const darkColors = getColors("dark");

/**
 * Lưới ảnh, video trên thẻ bài (MASTER mục 7): bo `radius-lg`, khe 4. 1 ô tỉ lệ 16:9; 2 ô đôi; 3 ô thì ô đầu cao
 * gấp đôi bên trái; 4 ô trở lên 2x2, ô cuối phủ đen 55% ghi "+N". Video là ô tối có nút phát tròn (chốt
 * 2026-12-01: không tải khung đầu trong feed). Ảnh cần cookie phiên (`useMediaSource`); chưa có cookie thì ô xám.
 * Cả lưới là một khối cho trình đọc màn hình; bấm vào là mở bài (thẻ bài lo phần bấm).
 */
export function PostMediaGrid({ media }: { media: MediaItem[] }) {
  if (media.length === 0) return null;
  const shown = media.slice(0, MAX_TILES);
  const extra = media.length - shown.length;
  const tile = (index: number) => (
    <MediaTile
      key={shown[index]!.id}
      item={shown[index]!}
      more={index === shown.length - 1 ? extra : 0}
    />
  );

  return (
    <View
      accessible
      accessibilityLabel={mediaSummary(media)}
      style={[styles.grid, { aspectRatio: shown.length === 1 ? 16 / 9 : 4 / 3 }]}
    >
      {shown.length === 1 ? tile(0) : null}
      {shown.length === 2 ? (
        <View style={styles.row}>
          {tile(0)}
          {tile(1)}
        </View>
      ) : null}
      {shown.length === 3 ? (
        <View style={styles.row}>
          {tile(0)}
          <View style={styles.column}>
            {tile(1)}
            {tile(2)}
          </View>
        </View>
      ) : null}
      {shown.length === 4 ? (
        <View style={styles.column}>
          <View style={styles.row}>
            {tile(0)}
            {tile(1)}
          </View>
          <View style={styles.row}>
            {tile(2)}
            {tile(3)}
          </View>
        </View>
      ) : null}
    </View>
  );
}

function MediaTile({ item, more }: { item: MediaItem; more: number }) {
  const { colors } = useTheme();
  const source = useMediaSource().file(item.id);
  const video = item.kind === MEDIA_KINDS.VIDEO;

  return (
    <View
      style={[styles.tile, { backgroundColor: video ? darkColors.card : colors.muted }]}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    >
      {!video && source ? (
        <Image
          source={source}
          contentFit="cover"
          transition={120}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      {video ? (
        <View style={[styles.play, { backgroundColor: mediaOverlay.play }]}>
          <Play
            size={20}
            color={darkColors.foreground}
            fill={darkColors.foreground}
            strokeWidth={2}
          />
        </View>
      ) : null}
      {more > 0 ? (
        <View
          style={[StyleSheet.absoluteFill, styles.more, { backgroundColor: mediaOverlay.more }]}
        >
          <Text style={[text.xl, font.bold, { color: darkColors.foreground }]}>+{more}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { width: "100%", borderRadius: radius.lg, overflow: "hidden" },
  row: { flex: 1, flexDirection: "row", gap: GAP },
  column: { flex: 1, gap: GAP },
  tile: { flex: 1, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  play: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  more: { alignItems: "center", justifyContent: "center" },
});
