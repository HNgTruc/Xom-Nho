import { useColorScheme } from "react-native";
import { useAccessibilityPrefs } from "@/lib/accessibility-prefs";
import { type GlassColors, getColors, glassColors, solidGlass } from "./index";

/**
 * Màu theo chế độ sáng/tối hiện tại của hệ thống (override pages/mobile.md), kèm các lớp kính (MASTER 2.4).
 * `translucent` là false khi máy bật "Giảm độ trong suốt": không ảnh nền, không làm mờ, tấm thành nền đặc.
 */
export function useTheme() {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const colors = getColors(scheme);
  const { reduceTransparency } = useAccessibilityPrefs();
  const translucent = !reduceTransparency;
  const glass: GlassColors = translucent ? glassColors[scheme] : solidGlass(colors);
  return { scheme, colors, glass, translucent } as const;
}
