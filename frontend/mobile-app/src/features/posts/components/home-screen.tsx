import { House } from "lucide-react-native";
import { EmptyState } from "@/components/empty-state";
import { TabScreen } from "@/components/tab-screen";
import { useTheme } from "@/theme/use-theme";

/** Tab Trang chủ. Bảng tin (cuộn vô hạn, kéo để làm mới) làm ở đợt Trang chủ của giai đoạn 6. */
export function HomeScreen() {
  const { colors } = useTheme();
  return (
    <TabScreen>
      <EmptyState
        icon={<House size={22} color={colors.accentForeground} strokeWidth={2} />}
        title="Bảng tin đang dựng"
        body="Bài của hàng xóm sẽ hiện ở đây trong bản tới."
      />
    </TabScreen>
  );
}
