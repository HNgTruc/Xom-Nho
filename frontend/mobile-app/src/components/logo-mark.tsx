import { View } from "react-native";
import Svg, { Path } from "react-native-svg";

// Cùng nét với `LogoMark` của @xom-nho/ui (MASTER mục 7 "Logo"): lưới 32, nét 3,75, đầu nét tròn
const LOGO_PATH =
  "M3.5 8C8 8 9.5 12 9.5 16C9.5 20 8 24 3.5 24M15.5 8C11 8 9.5 12 9.5 16C9.5 20 11 24 14.5 24C17 24 18.5 22.5 18.5 20V13A5 5 0 0 1 28.5 13V24";

/**
 * Biểu trưng "xn chữ ký", một màu. Đặt cạnh chữ "Xóm Nhỏ" thì là hình trang trí (mặc định, trình đọc màn hình bỏ
 * qua); đứng một mình thì truyền `label`. Nhãn đặt ở `View` bọc ngoài, không đặt thẳng lên `Svg`.
 */
export function LogoMark({
  size = 28,
  color,
  label,
}: {
  size?: number;
  color: string;
  label?: string;
}) {
  return (
    <View
      accessible={Boolean(label)}
      accessibilityRole={label ? "image" : undefined}
      accessibilityLabel={label}
      accessibilityElementsHidden={!label}
      importantForAccessibility={label ? "yes" : "no-hide-descendants"}
    >
      <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
        <Path
          d={LOGO_PATH}
          stroke={color}
          strokeWidth={3.75}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}
