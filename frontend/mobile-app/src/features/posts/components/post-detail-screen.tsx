import { FileText } from "lucide-react-native";
import { ScrollView, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BackButton } from "@/components/back-button";
import { EmptyState } from "@/components/empty-state";
import { layout, space } from "@/theme";
import { useTheme } from "@/theme/use-theme";

/**
 * Màn chi tiết bài (`bai-viet/[slug]`, deep link `xomnho://bai-viet/<slug>`). Tạm thời (chốt 2026-12-01): nút quay
 * lại và câu "đang dựng"; nội dung bài, ảnh, video, bình luận làm ở đợt Chi tiết bài của giai đoạn 6.
 */
export function PostDetailScreen({ slug: _slug }: { slug: string }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      contentContainerStyle={[
        styles.container,
        { paddingTop: insets.top + space[2], paddingBottom: insets.bottom + space[6] },
      ]}
    >
      <BackButton />
      <EmptyState
        icon={<FileText size={22} color={colors.accentForeground} strokeWidth={2} />}
        title="Trang bài đang dựng"
        body="Bản tới bạn sẽ đọc được cả bài, xem ảnh, video và bình luận ở đây."
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: layout.gutter.phone, gap: space[3] },
});
