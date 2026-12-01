import type { CommentPreview } from "@xom-nho/api";
import { StyleSheet, Text, View } from "react-native";
import { font, radius, space, text } from "@/theme";
import { useTheme } from "@/theme/use-theme";

/**
 * Tối đa 2 bình luận xem trước dưới thẻ bài, trên nền `muted` (pages/mobile.md): tên đậm rồi nội dung, tối đa 2
 * dòng; xếp cũ trước, mới sau để đọc xuôi (API trả mới nhất trước). Chữ thường, không render gì khác.
 */
export function LatestComments({ comments }: { comments: CommentPreview[] }) {
  const { colors } = useTheme();
  if (comments.length === 0) return null;

  return (
    <View style={[styles.box, { backgroundColor: colors.muted }]}>
      {[...comments].reverse().map((comment) => (
        <Text key={comment.id} numberOfLines={2} style={[text.sm, { color: colors.foreground }]}>
          <Text style={font.semibold}>{comment.author.name} </Text>
          {comment.content}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    gap: space[2],
    paddingHorizontal: space[3],
    paddingVertical: space[2],
    borderRadius: radius.md,
  },
});
