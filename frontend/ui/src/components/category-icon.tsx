import type * as React from "react";
import { cn } from "cn";
import {
  type CategoryGlyphName,
  categoryGlyphs,
  isCategoryGlyphName,
} from "../tokens/category-glyphs";

// Biểu tượng điều hướng và danh mục (MASTER mục 6 "Biểu tượng danh mục"). Lưới 24, nét 2, đầu nét và góc tròn
// như Lucide để đứng cạnh các biểu tượng khác; mỗi danh mục là một đồ vật quen trong nhà, có một nét cong chữ S
// cùng họ với logo chữ ký. Tô bằng currentColor: màu do nơi dùng đặt (màu chữ danh mục, MASTER mục 2.2).
// Nét vẽ danh mục nằm ở `tokens/category-glyphs.ts` để app (react-native-svg) vẽ cùng hình.

type IconProps = Omit<React.ComponentProps<"svg">, "children">;

function Glyph({ className, children, ...props }: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={cn("size-5 shrink-0", className)}
      {...props}
    >
      {children}
    </svg>
  );
}

type CategoryIconName = CategoryGlyphName;
const isCategoryIconName = isCategoryGlyphName;

/**
 * Biểu tượng của một danh mục. `icon` không có hoặc là khóa lạ thì không vẽ gì (trả `null`):
 * nơi dùng tự hiện chấm màu thay thế. Luôn là hình trang trí, tên danh mục đi kèm bằng chữ.
 */
function CategoryIcon({ icon, ...props }: IconProps & { icon: string | null | undefined }) {
  if (!icon || !isCategoryIconName(icon)) return null;
  return (
    <Glyph data-slot="category-icon" data-icon={icon} {...props}>
      {categoryGlyphs[icon].map((d) => (
        <path key={d} d={d} />
      ))}
    </Glyph>
  );
}

/** Trang chủ: bảng tin, tấm bài phía trước và mép tấm bài sau. */
function HomeFeedIcon(props: IconProps) {
  return (
    <Glyph data-slot="home-feed-icon" {...props}>
      <path d="M7 3.5h10" />
      <rect x="3.5" y="7" width="17" height="13.5" rx="3" />
      <path d="M7.5 11.5h9M7.5 15.5h5.5" />
    </Glyph>
  );
}

/** Chủ đề: ba ô vuông và một ô tròn. */
function TopicsIcon(props: IconProps) {
  return (
    <Glyph data-slot="topics-icon" {...props}>
      <rect x="3.5" y="3.5" width="7" height="7" rx="2" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="2" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="2" />
      <circle cx="17" cy="17" r="3.5" />
    </Glyph>
  );
}

export { CategoryIcon, HomeFeedIcon, TopicsIcon, isCategoryIconName };
export type { CategoryIconName };
