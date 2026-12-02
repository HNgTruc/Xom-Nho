import { categoryGlyphs, isCategoryGlyphName } from "@xom-nho/ui/tokens";
import { View } from "react-native";
import Svg, { Path } from "react-native-svg";

/**
 * Biểu tượng của một danh mục (MASTER mục 6), cùng nét vẽ với web (`@xom-nho/ui/tokens`, `categoryGlyphs`): lưới
 * 24, nét 2, tô bằng `color`. Khóa không có hay khóa lạ (app bản cũ chưa biết) thì không vẽ gì: nơi dùng hiện chấm
 * màu thay thế. Luôn là hình trang trí, tên danh mục đi kèm bằng chữ.
 */
export function CategoryIcon({
  icon,
  color,
  size = 16,
}: {
  icon: string | null | undefined;
  color: string;
  size?: number;
}) {
  if (!icon || !isCategoryGlyphName(icon)) return null;
  return (
    // Ẩn với trình đọc màn hình ở lớp View: Svg trên bản web không nhận các prop trợ năng này
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {categoryGlyphs[icon].map((d) => (
          <Path key={d} d={d} />
        ))}
      </Svg>
    </View>
  );
}
