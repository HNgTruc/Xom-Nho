import { Image } from "expo-image";
import { X } from "lucide-react-native";
import { useMemo, useState } from "react";
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { MediaSource } from "@/lib/media-source";
import { useAccessibilityPrefs } from "@/lib/accessibility-prefs";
import { font, getColors, mediaOverlay, radius, space, text } from "@/theme";

const MAX_SCALE = 4;
const DOUBLE_TAP_SCALE = 2.5;
const dark = getColors("dark");

/**
 * Lớp xem ảnh to (chốt 2026-12-01): nền tối, vuốt ngang qua ảnh khác, chụm hai ngón để phóng to (tối đa 4 lần),
 * chạm hai lần để phóng to / thu lại, kéo khi đang phóng to. Nút Đóng tròn 44 ở góc trên, nút Back của Android cũng
 * đóng. Bật Giảm chuyển động thì không có hiệu ứng mở và phóng.
 */
export function ImageViewer({
  images,
  startIndex,
  visible,
  onClose,
}: {
  images: { id: string; source: MediaSource; label: string }[];
  startIndex: number;
  visible: boolean;
  onClose: () => void;
}) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { reduceMotion } = useAccessibilityPrefs();
  const [index, setIndex] = useState(startIndex);
  const [zoomed, setZoomed] = useState(false);

  return (
    <Modal
      visible={visible}
      onRequestClose={onClose}
      animationType={reduceMotion ? "none" : "fade"}
      statusBarTranslucent
      navigationBarTranslucent
      onShow={() => setIndex(startIndex)}
    >
      {/* Modal là cây hiển thị riêng: cử chỉ trong đó cần gốc riêng (Android) */}
      <GestureHandlerRootView style={[styles.root, { backgroundColor: dark.background }]}>
        <FlatList
          data={images}
          keyExtractor={(item) => item.id}
          horizontal
          pagingEnabled
          scrollEnabled={!zoomed}
          initialScrollIndex={startIndex}
          getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(event) =>
            setIndex(Math.round(event.nativeEvent.contentOffset.x / width))
          }
          renderItem={({ item }) => (
            <View style={{ width }}>
              <ZoomableImage
                source={item.source}
                label={item.label}
                reduceMotion={reduceMotion}
                zoomed={zoomed}
                onZoomChange={setZoomed}
              />
            </View>
          )}
        />

        <View style={[styles.top, { top: insets.top + space[2] }]} pointerEvents="box-none">
          {images.length > 1 ? (
            <View style={[styles.counter, { backgroundColor: mediaOverlay.play }]}>
              <Text style={[text.sm, font.semibold, { color: dark.foreground }]}>
                {index + 1}/{images.length}
              </Text>
            </View>
          ) : (
            <View />
          )}
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Đóng"
            style={({ pressed }) => [
              styles.close,
              { backgroundColor: mediaOverlay.play, opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <X size={22} color={dark.foreground} strokeWidth={2} />
          </Pressable>
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
}

function ZoomableImage({
  source,
  label,
  reduceMotion,
  zoomed,
  onZoomChange,
}: {
  source: MediaSource;
  label: string;
  reduceMotion: boolean;
  /** Đang phóng to: bật kéo ảnh, tắt vuốt sang ảnh khác (danh sách bên ngoài) */
  zoomed: boolean;
  onZoomChange: (zoomed: boolean) => void;
}) {
  const scale = useSharedValue(1);
  const saved = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const savedX = useSharedValue(0);
  const savedY = useSharedValue(0);

  const gesture = useMemo(() => {
    const settle = (value: number) => {
      "worklet";
      return reduceMotion ? value : withTiming(value, { duration: 200 });
    };
    const reset = () => {
      "worklet";
      scale.set(settle(1));
      saved.set(1);
      x.set(settle(0));
      y.set(settle(0));
      savedX.set(0);
      savedY.set(0);
      scheduleOnRN(onZoomChange, false);
    };

    const pinch = Gesture.Pinch()
      .onUpdate((event) => {
        scale.set(Math.min(Math.max(saved.get() * event.scale, 0.8), MAX_SCALE));
      })
      .onEnd(() => {
        if (scale.get() <= 1.05) {
          reset();
          return;
        }
        saved.set(scale.get());
        scheduleOnRN(onZoomChange, true);
      });

    // Chỉ kéo được khi đang phóng to; ảnh thường để danh sách vuốt ngang qua ảnh khác
    const pan = Gesture.Pan()
      .enabled(zoomed)
      .averageTouches(true)
      .onUpdate((event) => {
        if (saved.get() <= 1) return;
        x.set(savedX.get() + event.translationX);
        y.set(savedY.get() + event.translationY);
      })
      .onEnd(() => {
        savedX.set(x.get());
        savedY.set(y.get());
      });

    const doubleTap = Gesture.Tap()
      .numberOfTaps(2)
      .onEnd(() => {
        if (saved.get() > 1) {
          reset();
          return;
        }
        scale.set(settle(DOUBLE_TAP_SCALE));
        saved.set(DOUBLE_TAP_SCALE);
        scheduleOnRN(onZoomChange, true);
      });

    return Gesture.Simultaneous(pinch, pan, doubleTap);
  }, [onZoomChange, reduceMotion, saved, savedX, savedY, scale, x, y, zoomed]);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }, { translateY: y.get() }, { scale: scale.get() }],
  }));

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View style={[styles.slide, style]}>
        <Image
          source={source}
          contentFit="contain"
          accessibilityLabel={label}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  slide: { flex: 1 },
  top: {
    position: "absolute",
    left: space[4],
    right: space[4],
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  counter: { paddingHorizontal: space[3], paddingVertical: space[1], borderRadius: radius.full },
  close: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
});
