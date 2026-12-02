import { COMPOSER_MESSAGES, MEDIA_KINDS } from "@xom-nho/api";
import { Image } from "expo-image";
import { CircleAlert, Play, X } from "lucide-react-native";
import { memo, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useMediaSource } from "@/hooks/use-media-source";
import { font, getColors, mediaOverlay, radius, space, text } from "@/theme";
import type { Attachment } from "../hooks/use-post-editor";
import { EDITOR_TEXT } from "../lib/editor-text";

const COLUMNS = 3;
const FILL = { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 } as const;
const GAP = space[2];

/**
 * Lưới ô xem trước ảnh, video trong form soạn bài (bản demo "Viết bài"): 3 cột ô vuông bo `radius-md`, nút gỡ tròn
 * 32 (vùng chạm 44 nhờ `hitSlop`) ở góc. Ô đang tải: lớp tối 45% + vòng xoay "Đang tải lên" (không có số %, chốt
 * 2026-12-02). Ô lỗi: lớp tối 60% + câu lỗi. Video không tải khung đầu: ô nền tối có nút phát, như ở feed.
 */
export function MediaTiles({
  attachments,
  onRemove,
}: {
  attachments: Attachment[];
  onRemove: (key: string) => void;
}) {
  const [width, setWidth] = useState(0);
  const size = width > 0 ? (width - GAP * (COLUMNS - 1)) / COLUMNS : 0;

  if (attachments.length === 0) return null;
  return (
    <View
      accessibilityLabel={`${attachments.length} ảnh, video đã chọn`}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={styles.grid}
    >
      {size > 0
        ? attachments.map((item) => (
            <MediaTile key={item.key} item={item} size={size} onRemove={onRemove} />
          ))
        : null}
    </View>
  );
}

const MediaTile = memo(function MediaTile({
  item,
  size,
  onRemove,
}: {
  item: Attachment;
  size: number;
  onRemove: (key: string) => void;
}) {
  const source = useMediaSource();
  // Ô video, lớp phủ luôn tối: dùng màu `card` của bộ tối như ô video ở feed
  const dark = getColors("dark");
  const video = item.kind === MEDIA_KINDS.VIDEO;
  const preview = item.file
    ? { uri: item.file.uri }
    : item.media
      ? source.file(item.media.id)
      : null;
  const status =
    item.status === "uploading"
      ? COMPOSER_MESSAGES.UPLOADING
      : item.status === "error"
        ? item.error
        : undefined;

  return (
    <View
      accessible
      accessibilityLabel={[video ? EDITOR_TEXT.VIDEO : "Ảnh", item.name, status]
        .filter(Boolean)
        .join(", ")}
      style={[styles.tile, { width: size, height: size, backgroundColor: dark.card }]}
    >
      {!video && preview ? (
        <Image source={preview} contentFit="cover" style={StyleSheet.absoluteFill} />
      ) : null}
      {video ? (
        <View style={styles.center}>
          <View style={[styles.play, { backgroundColor: mediaOverlay.play }]}>
            <Play size={18} color={dark.foreground} fill={dark.foreground} strokeWidth={2} />
          </View>
        </View>
      ) : null}

      {item.status === "uploading" ? (
        <View style={[styles.overlay, { backgroundColor: "rgba(0, 0, 0, 0.45)" }]}>
          <ActivityIndicator color={dark.foreground} />
          <Text style={[text.xs, font.semibold, { color: dark.foreground }]}>
            {COMPOSER_MESSAGES.UPLOADING}
          </Text>
        </View>
      ) : null}
      {item.status === "error" ? (
        <View style={[styles.overlay, styles.errorOverlay, { backgroundColor: mediaOverlay.play }]}>
          <CircleAlert size={18} color={dark.foreground} strokeWidth={2} />
          <Text
            numberOfLines={4}
            style={[text.xs, font.medium, styles.errorText, { color: dark.foreground }]}
          >
            {item.error}
          </Text>
        </View>
      ) : null}

      <Pressable
        onPress={() => onRemove(item.key)}
        accessibilityRole="button"
        accessibilityLabel={`${COMPOSER_MESSAGES.REMOVE_MEDIA}: ${item.name}`}
        hitSlop={6}
        style={({ pressed }) => [
          styles.remove,
          { backgroundColor: mediaOverlay.play, opacity: pressed ? 0.7 : 1 },
        ]}
      >
        <X size={16} color={dark.foreground} strokeWidth={2.25} />
      </Pressable>
    </View>
  );
});

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: GAP },
  tile: { borderRadius: radius.md, overflow: "hidden" },
  center: { ...FILL, alignItems: "center", justifyContent: "center" },
  play: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  overlay: {
    ...FILL,
    alignItems: "center",
    justifyContent: "center",
    gap: space[1],
    padding: space[2],
  },
  errorOverlay: { paddingTop: space[8] },
  errorText: { textAlign: "center" },
  remove: {
    position: "absolute",
    top: space[1],
    right: space[1],
    width: 32,
    height: 32,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
});
