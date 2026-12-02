import {
  isModeratedPost,
  POST_STATUS_LABELS,
  POST_STATUSES,
  type PostStatus,
  postStatusNote,
} from "@xom-nho/api";
import {
  Check,
  CircleAlert,
  Clock,
  EyeOff,
  Info,
  type LucideIcon,
  Pencil,
  X,
} from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";
import { font, radius, space, statusBadgeColors, text } from "@/theme";
import { useTheme } from "@/theme/use-theme";

// Màu và biểu tượng theo MASTER 2.3 (như `PostStatusBadge` của web): luôn có chữ và biểu tượng
const STATUS_STYLE: Record<PostStatus, { tone: string; icon: LucideIcon }> = {
  [POST_STATUSES.DRAFT]: { tone: "draft", icon: Pencil },
  [POST_STATUSES.PENDING]: { tone: "pending", icon: Clock },
  [POST_STATUSES.PUBLISHED]: { tone: "published", icon: Check },
  [POST_STATUSES.REJECTED]: { tone: "rejected", icon: X },
  [POST_STATUSES.ARCHIVED]: { tone: "hidden", icon: EyeOff },
};

/**
 * Hộp trạng thái trên bài chưa đăng hay đang ẩn (bài của tôi, MASTER mục 6, 7; như `PostStatusNote` của web): badge
 * trạng thái (chữ + biểu tượng) và một câu giải thích (`postStatusNote` của `@xom-nho/api`). Bị từ chối, hay bị
 * trưởng xóm ẩn kèm lý do: hộp viền và chữ `destructive` trên nền `destructive` nhạt. Bài đã đăng: không hiện gì.
 */
export function PostStatusNote({
  post,
}: {
  post: { status: PostStatus; rejectReason: string | null };
}) {
  const { colors, scheme } = useTheme();
  const note = postStatusNote(post);
  if (note === null) return null;

  // Trạng thái lạ (backend thêm mà app bản cũ chưa biết): hiện như bản nháp
  const style = STATUS_STYLE[post.status] ?? STATUS_STYLE[POST_STATUSES.DRAFT];
  const badge = statusBadgeColors(style.tone, scheme);
  const moderated = isModeratedPost(post);
  const fg = moderated ? colors.destructive : colors.foreground;
  const NoteIcon = moderated ? CircleAlert : Info;
  const BadgeIcon = style.icon;

  return (
    <View
      style={[
        styles.box,
        moderated
          ? // Viền `destructive` 30%, nền 10% (mã hex 8 chữ số) như hộp của web
            {
              borderColor: `${colors.destructive}4D`,
              backgroundColor: `${colors.destructive}1A`,
            }
          : { borderColor: colors.border, backgroundColor: colors.muted },
      ]}
    >
      <View style={[styles.badge, { backgroundColor: badge.bg }]}>
        <BadgeIcon size={14} color={badge.fg} strokeWidth={2} />
        <Text style={[text.sm, font.semibold, { color: badge.fg }]}>
          {POST_STATUS_LABELS[post.status] ?? POST_STATUS_LABELS[POST_STATUSES.DRAFT]}
        </Text>
      </View>
      <View style={styles.row}>
        <NoteIcon size={18} color={fg} strokeWidth={1.75} style={styles.icon} />
        <Text style={[text.sm, styles.note, { color: fg }]}>{note}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: 1, borderRadius: radius.md, padding: space[3], gap: space[2] },
  badge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: space[1],
    minHeight: 26,
    paddingHorizontal: space[2],
    borderRadius: radius.full,
  },
  row: { flexDirection: "row", alignItems: "flex-start", gap: space[2] },
  icon: { marginTop: 1 },
  note: { flex: 1 },
});
