import { Search } from "lucide-react-native";
import { EmptyState } from "@/components/empty-state";
import { TabScreen } from "@/components/tab-screen";
import { useTheme } from "@/theme/use-theme";

/** Tab Tìm kiếm. Ô tìm, lọc danh mục làm ở đợt Tìm kiếm của giai đoạn 6. */
export function SearchScreen() {
  const { colors } = useTheme();
  return (
    <TabScreen>
      <EmptyState
        icon={<Search size={22} color={colors.accentForeground} strokeWidth={2} />}
        title="Tìm kiếm đang dựng"
        body="Bạn sẽ tìm được bài trong xóm, gõ có dấu hay không dấu đều được."
      />
    </TabScreen>
  );
}
