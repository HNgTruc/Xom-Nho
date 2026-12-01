import { type ReactNode, useEffect, useState } from "react";
import { Animated, Easing, type StyleProp, type ViewStyle } from "react-native";
import { useAccessibilityPrefs } from "@/lib/accessibility-prefs";
import { motion } from "@/theme";

const enterEasing = Easing.bezier(
  motion.easing.enterBezier[0],
  motion.easing.enterBezier[1],
  motion.easing.enterBezier[2],
  motion.easing.enterBezier[3],
);

/**
 * Khối hiện ra khi màn mở (MASTER mục 5, `rise-in`): mờ → rõ, trượt lên 8, 360ms; khối bậc `step` trễ 35ms mỗi bậc,
 * tối đa 6 bậc. Bật "Giảm chuyển động" thì hiện ngay. Chỉ animate `opacity`, `transform` (chạy trên luồng giao diện).
 */
export function RiseIn({
  step = 0,
  style,
  children,
}: {
  step?: number;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const { reduceMotion } = useAccessibilityPrefs();
  const [progress] = useState(() => new Animated.Value(reduceMotion ? 1 : 0));

  useEffect(() => {
    if (reduceMotion) {
      progress.setValue(1);
      return;
    }
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: motion.duration.enter,
      delay: Math.min(step, motion.stagger.maxSteps) * motion.stagger.step,
      easing: enterEasing,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [progress, reduceMotion, step]);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: progress,
          transform: [
            {
              translateY: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [motion.enterOffset, 0],
              }),
            },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}
