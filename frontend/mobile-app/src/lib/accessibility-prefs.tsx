import { createContext, type ReactNode, useContext, useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";

export interface AccessibilityPrefs {
  /** "Giảm chuyển động" của hệ thống: bỏ trễ, bỏ chuyển động, hiện ngay trạng thái cuối (MASTER mục 5) */
  reduceMotion: boolean;
  /** "Giảm độ trong suốt" (iOS): kính thành nền đặc, không làm mờ (MASTER 2.4, pages/mobile.md) */
  reduceTransparency: boolean;
}

const DEFAULT_PREFS: AccessibilityPrefs = { reduceMotion: false, reduceTransparency: false };

const AccessibilityPrefsContext = createContext<AccessibilityPrefs>(DEFAULT_PREFS);

/** Đọc hai cài đặt trợ năng một lần khi mở app và theo dõi khi người dùng đổi trong Cài đặt của máy. */
export function AccessibilityPrefsProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState(DEFAULT_PREFS);

  useEffect(() => {
    let active = true;
    const update = (patch: Partial<AccessibilityPrefs>) => {
      if (active) setPrefs((current) => ({ ...current, ...patch }));
    };
    // Không phải nền tảng nào cũng có đủ hàm ("Giảm độ trong suốt" chỉ iOS có; bản web của react-native-web thiếu
    // hàm này): thiếu thì coi như tắt, không để lỗi làm hỏng cả app
    const read = (key: "isReduceMotionEnabled" | "isReduceTransparencyEnabled") =>
      typeof AccessibilityInfo[key] === "function"
        ? AccessibilityInfo[key]().catch(() => false)
        : Promise.resolve(false);
    Promise.all([read("isReduceMotionEnabled"), read("isReduceTransparencyEnabled")]).then(
      ([reduceMotion, reduceTransparency]) => update({ reduceMotion, reduceTransparency }),
    );

    const subscriptions = [
      AccessibilityInfo.addEventListener?.("reduceMotionChanged", (reduceMotion) =>
        update({ reduceMotion }),
      ),
      AccessibilityInfo.addEventListener?.("reduceTransparencyChanged", (reduceTransparency) =>
        update({ reduceTransparency }),
      ),
    ];
    return () => {
      active = false;
      for (const subscription of subscriptions) subscription?.remove();
    };
  }, []);

  return (
    <AccessibilityPrefsContext.Provider value={prefs}>
      {children}
    </AccessibilityPrefsContext.Provider>
  );
}

export function useAccessibilityPrefs(): AccessibilityPrefs {
  return useContext(AccessibilityPrefsContext);
}
