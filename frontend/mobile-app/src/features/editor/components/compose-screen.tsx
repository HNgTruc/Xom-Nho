import { SquarePen } from "lucide-react-native";
import { EmptyState } from "@/components/empty-state";
import { TabScreen } from "@/components/tab-screen";
import { useTheme } from "@/theme/use-theme";

/** Tab Viết. Soạn bài kèm ảnh, video làm ở đợt Viết bài của giai đoạn 6. */
export function ComposeScreen() {
  const { colors } = useTheme();
  return (
    <TabScreen>
      <EmptyState
        icon={<SquarePen size={22} color={colors.accentForeground} strokeWidth={2} />}
        title="Viết bài đang dựng"
        body="Sắp tới bạn sẽ kể chuyện kèm ảnh, video ngay trên điện thoại."
      />
    </TabScreen>
  );
}
