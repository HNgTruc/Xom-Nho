import { colors, fontSize, glass, statusColors } from "@xom-nho/ui/tokens";
import { describe, expect, it } from "vitest";
import {
  categoryBadgeColors,
  font,
  fonts,
  getColors,
  glassColors,
  solidGlass,
  statusBadgeColors,
  text,
  toRgba,
} from "./index";

describe("theme của app", () => {
  it("dùng đúng bộ màu sáng/tối của ui", () => {
    expect(getColors("light")).toBe(colors.light);
    expect(getColors("dark")).toBe(colors.dark);
  });

  it("chưa biết chế độ của hệ thống thì dùng màu sáng", () => {
    expect(getColors(null)).toBe(colors.light);
    expect(getColors(undefined)).toBe(colors.light);
  });

  it("đổi cỡ chữ token sang fontSize/lineHeight của React Native, font thường Be Vietnam Pro", () => {
    expect(text.base).toEqual({
      fontSize: fontSize.base.size,
      lineHeight: fontSize.base.lineHeight,
      fontFamily: "BeVietnamPro_400Regular",
    });
    expect(Object.keys(text)).toEqual(Object.keys(fontSize));
  });

  it("độ đậm là font riêng (React Native không chọn file font theo fontWeight)", () => {
    expect(font.semibold).toEqual({ fontFamily: fonts.semibold });
    expect(font.bold.fontFamily).toBe("BeVietnamPro_700Bold");
  });

  it("đổi màu kính sang rgba(...) để bản web của app cũng đọc được, kể cả trong boxShadow", () => {
    expect(toRgba("rgb(9 9 11 / 0.68)")).toBe("rgba(9, 9, 11, 0.68)");
    expect(toRgba("0 1px 2px rgb(9 9 11 / 0.04), 0 8px 24px rgb(9 9 11 / 0.06)")).toBe(
      "0 1px 2px rgba(9, 9, 11, 0.04), 0 8px 24px rgba(9, 9, 11, 0.06)",
    );
    expect(toRgba("#FFFFFF")).toBe("#FFFFFF");
    expect(glassColors.dark.surface).toBe("rgba(9, 9, 11, 0.68)");
    expect(Object.keys(glassColors.light)).toEqual(Object.keys(glass.light));
  });

  it("màu badge danh mục theo chế độ; khóa màu lạ thì dùng muted, không lỗi", () => {
    expect(categoryBadgeColors("amber", "light")).toEqual({ fg: "#B45309", bg: "#FEF3C7" });
    expect(categoryBadgeColors("amber", "dark")).toEqual({ fg: "#FBBF24", bg: "#382F1C" });
    expect(categoryBadgeColors("teal", "dark")).toEqual({
      fg: colors.dark.foreground,
      bg: colors.dark.muted,
    });
  });

  it("màu badge trạng thái theo chế độ; khóa lạ thì dùng màu bản nháp", () => {
    expect(statusBadgeColors("hidden", "light")).toEqual(statusColors.hidden.light);
    expect(statusBadgeColors("rejected", "dark")).toEqual(statusColors.rejected.dark);
    expect(statusBadgeColors("scheduled", "dark")).toEqual(statusColors.draft.dark);
  });

  it("tắt kính: đủ mọi lớp kính, khung là background, tấm là card đặc", () => {
    const solid = solidGlass(colors.dark);
    expect(Object.keys(solid).sort()).toEqual(Object.keys(glass.dark).sort());
    expect(solid.shell).toBe(colors.dark.background);
    expect(solid.surface).toBe(colors.dark.card);
    expect(solid.strong).toBe(colors.dark.card);
  });
});
