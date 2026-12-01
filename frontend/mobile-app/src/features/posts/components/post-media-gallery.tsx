import { MEDIA_KINDS, type MediaItem } from "@xom-nho/api";
import { Image } from "expo-image";
import { useVideoPlayer, VideoView } from "expo-video";
import { useState } from "react";
import { Platform, Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { useMediaSource } from "@/hooks/use-media-source";
import type { MediaSource } from "@/lib/media-source";
import { getColors, radius, space } from "@/theme";
import { useTheme } from "@/theme/use-theme";
import { ImageViewer } from "./image-viewer";

const dark = getColors("dark");

/** Nhãn ảnh cho trình đọc màn hình, như web: "Ảnh 2 trong bài của Lan Anh". */
function imageLabel(index: number, total: number, authorName: string): string {
  return total > 1
    ? `Ảnh ${index + 1} trong bài của ${authorName}`
    : `Ảnh trong bài của ${authorName}`;
}

/**
 * Ảnh, video ở trang bài (MASTER mục 7): xếp dọc theo thứ tự trong bài. Ảnh giữ tỉ lệ thật, cao tối đa 80% màn
 * hình; bấm vào thì mở lớp xem ảnh to (chốt 2026-12-01). Video có điều khiển của hệ điều hành, nền tối, tỉ lệ 16:9.
 * Ảnh, video cần cookie phiên (`useMediaSource`); chưa có cookie thì ô xám giữ chỗ.
 */
export function PostMediaGallery({
  media,
  authorName,
}: {
  media: MediaItem[];
  authorName: string;
}) {
  const { file } = useMediaSource();
  const [viewer, setViewer] = useState<number | null>(null);
  if (media.length === 0) return null;

  const images = media
    .filter((item) => item.kind !== MEDIA_KINDS.VIDEO)
    .map((item, index, all) => ({
      id: item.id,
      source: file(item.id),
      label: imageLabel(index, all.length, authorName),
    }));
  const viewable = images.flatMap((image) =>
    image.source ? [{ id: image.id, source: image.source, label: image.label }] : [],
  );

  return (
    <View style={styles.gallery}>
      {media.map((item) => {
        if (item.kind === MEDIA_KINDS.VIDEO) {
          const source = file(item.id);
          return source ? (
            <PostVideo key={item.id} source={source} />
          ) : (
            <View key={item.id} style={[styles.video, { backgroundColor: dark.background }]} />
          );
        }
        const image = images.find((entry) => entry.id === item.id)!;
        return (
          <PostImage
            key={item.id}
            source={image.source}
            label={image.label}
            onPress={() => {
              const index = viewable.findIndex((entry) => entry.id === item.id);
              if (index >= 0) setViewer(index);
            }}
          />
        );
      })}
      {viewable.length > 0 ? (
        <ImageViewer
          images={viewable}
          startIndex={viewer ?? 0}
          visible={viewer !== null}
          onClose={() => setViewer(null)}
        />
      ) : null}
    </View>
  );
}

function PostImage({
  source,
  label,
  onPress,
}: {
  source: MediaSource | null;
  label: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const { height } = useWindowDimensions();
  // Chưa biết tỉ lệ thật thì giữ chỗ 4:3, tải xong thì đổi theo ảnh
  const [ratio, setRatio] = useState(4 / 3);

  return (
    <Pressable
      onPress={onPress}
      disabled={!source}
      accessibilityRole="imagebutton"
      accessibilityLabel={label}
      accessibilityHint="Mở ảnh to"
      style={({ pressed }) => ({ opacity: pressed && Platform.OS === "ios" ? 0.7 : 1 })}
    >
      <View
        style={[
          styles.image,
          { aspectRatio: ratio, maxHeight: height * 0.8, backgroundColor: colors.muted },
        ]}
      >
        {source ? (
          <Image
            source={source}
            contentFit="contain"
            transition={120}
            onLoad={(event) => {
              const { width: w, height: h } = event.source;
              if (w > 0 && h > 0) setRatio(w / h);
            }}
            style={StyleSheet.absoluteFill}
          />
        ) : null}
      </View>
    </Pressable>
  );
}

/** Video có điều khiển; chỉ dựng khi đã có nguồn (kèm cookie), vì trình phát giữ nguồn lúc tạo. */
function PostVideo({ source }: { source: MediaSource }) {
  const player = useVideoPlayer({ uri: source.uri, headers: source.headers });

  return (
    <VideoView
      player={player}
      nativeControls
      contentFit="contain"
      fullscreenOptions={{ enable: true }}
      accessibilityLabel="Video trong bài"
      style={[styles.video, { backgroundColor: dark.background }]}
    />
  );
}

const styles = StyleSheet.create({
  gallery: { gap: space[3] },
  image: { width: "100%", borderRadius: radius.lg, overflow: "hidden" },
  video: { width: "100%", aspectRatio: 16 / 9, borderRadius: radius.lg, overflow: "hidden" },
});
