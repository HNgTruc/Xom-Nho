import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Animated, Easing, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import { useAccessibilityPrefs } from "@/lib/accessibility-prefs";
import { motion } from "@/theme";
import { nextCollapsed, type ScrollTracker } from "./tab-chrome-logic";

const glide = Easing.bezier(
  motion.easing.bezier[0],
  motion.easing.bezier[1],
  motion.easing.bezier[2],
  motion.easing.bezier[3],
);

interface TabChrome {
  /** 0: đủ (header hiện, thanh tab đủ nhãn), 1: thu gọn khi đang cuộn xuống */
  collapse: Animated.Value;
  /** Gắn vào `onScroll` của danh sách trong một tab (cùng `scrollEventThrottle={16}`) */
  onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
  /** Hiện lại đủ (đổi tab, kéo để làm mới) */
  expand: () => void;
}

const TabChromeContext = createContext<TabChrome | null>(null);

/**
 * Header và thanh tab co lại khi cuộn xuống, hiện lại khi cuộn lên (pages/mobile.md, "Điều hướng"): cuộn quá 48 và
 * mỗi lần lệch ≥ 6 mới đổi. Bật "Giảm chuyển động" thì luôn đủ, không co.
 */
export function TabChromeProvider({ children }: { children: ReactNode }) {
  const { reduceMotion } = useAccessibilityPrefs();
  const [collapse] = useState(() => new Animated.Value(0));
  const tracker = useRef<ScrollTracker>({ lastY: 0, collapsed: false });

  const setCollapsed = useCallback(
    (collapsed: boolean) => {
      tracker.current.collapsed = collapsed;
      Animated.timing(collapse, {
        toValue: collapsed ? 1 : 0,
        duration: motion.duration.base,
        easing: glide,
        useNativeDriver: true,
      }).start();
    },
    [collapse],
  );

  const expand = useCallback(() => {
    tracker.current.lastY = 0;
    if (tracker.current.collapsed) setCollapsed(false);
  }, [setCollapsed]);

  const onScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (reduceMotion) return;
      const next = nextCollapsed(tracker.current, event.nativeEvent.contentOffset.y);
      if (next !== null) setCollapsed(next);
    },
    [reduceMotion, setCollapsed],
  );

  // Bật "Giảm chuyển động" giữa chừng: hiện lại đủ ngay
  useEffect(() => {
    if (!reduceMotion) return;
    tracker.current.collapsed = false;
    collapse.setValue(0);
  }, [collapse, reduceMotion]);

  const value = useMemo(() => ({ collapse, onScroll, expand }), [collapse, onScroll, expand]);
  return <TabChromeContext.Provider value={value}>{children}</TabChromeContext.Provider>;
}

export function useTabChrome(): TabChrome {
  const chrome = useContext(TabChromeContext);
  if (!chrome)
    throw new Error("useTabChrome phải nằm trong TabChromeProvider ((tabs)/_layout.tsx)");
  return chrome;
}
