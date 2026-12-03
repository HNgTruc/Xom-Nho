import { formatDate, type PublicProfile, ROLE_LABELS } from "@xom-nho/api";
import { Image } from "expo-image";
import { Ellipsis, MapPin } from "lucide-react-native";
import { type ReactNode, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Avatar } from "@/components/avatar";
import { GlassPanel } from "@/components/glass";
import { useMediaSource } from "@/hooks/use-media-source";
import { backdropDim, font, getColors, mediaOverlay, radius, space, text } from "@/theme";
import { useTheme } from "@/theme/use-theme";

const numberFormat = new Intl.NumberFormat("vi-VN");
const AVATAR_SIZE = 96;

/**
 * Đầu hồ sơ (docs/tinh-nang.md mục 1.3, bản demo "Cá nhân", như `ProfileHeader` của web): tấm `glass` bo `radius-xl`,
 * ảnh bìa 3:1 (chưa có hay lỗi thì nền `accent`, tối thì `accent` 25%; chế độ tối giảm sáng 25%, pages/mobile.md), ảnh đại diện 96 viền
 * `card` 4 đè lên mép ảnh bìa, tên 24/700, vai trò, @username, giới thiệu (giữ xuống dòng), nơi ở, ngày tham gia, số
 * bài, số bạn bè. `onMore`: nút "…" tròn 44 ở góc trên phải ảnh bìa (hồ sơ của mình: Bạn bè, Đăng xuất; người
 * khác: Chặn). `actions`: hàng nút ở cuối tấm (hồ sơ người khác: nút kết bạn).
 */
export function ProfileHeader({
  profile,
  self = false,
  onMore,
  moreLabel = "Tùy chọn tài khoản",
  actions,
}: {
  profile: PublicProfile;
  /** Hồ sơ của người đang xem: ảnh đại diện chữ cái nền `accent` */
  self?: boolean;
  onMore?: () => void;
  /** Nhãn đọc của nút "…" */
  moreLabel?: string;
  actions?: ReactNode;
}) {
  const { colors, scheme } = useTheme();
  const source = useMediaSource();
  const [coverFailed, setCoverFailed] = useState(false);
  const cover = profile.coverId && !coverFailed ? source.file(profile.coverId) : null;
  const onPhoto = getColors("dark");

  return (
    <GlassPanel style={styles.panel}>
      <View
        style={[
          styles.cover,
          // Chưa có ảnh bìa: nền `accent`; chế độ tối hạ còn 25% để dải màu sáng không chói trên tấm tối
          { backgroundColor: scheme === "dark" ? `${colors.accent}40` : colors.accent },
        ]}
      >
        {cover ? (
          <Image
            source={cover}
            contentFit="cover"
            accessibilityLabel={`Ảnh bìa của ${profile.name}`}
            onError={() => setCoverFailed(true)}
            style={StyleSheet.absoluteFill}
          />
        ) : null}
        {cover && scheme === "dark" ? (
          <View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, { backgroundColor: backdropDim }]}
          />
        ) : null}
        {onMore ? (
          <Pressable
            onPress={onMore}
            accessibilityRole="button"
            accessibilityLabel={moreLabel}
            style={({ pressed }) => [
              styles.more,
              { backgroundColor: mediaOverlay.play, opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <Ellipsis size={22} color={onPhoto.foreground} strokeWidth={2} />
          </Pressable>
        ) : null}
      </View>

      <View style={styles.body}>
        <View style={[styles.avatar, { borderColor: colors.card, backgroundColor: colors.card }]}>
          <Avatar user={profile} size={AVATAR_SIZE - 8} self={self} />
        </View>

        <View style={styles.names}>
          <Text
            accessibilityRole="header"
            style={[text["2xl"], font.bold, { color: colors.foreground }]}
          >
            {profile.name}
          </Text>
          <View style={styles.handleRow}>
            {profile.username ? (
              <Text style={[text.sm, { color: colors.mutedForeground }]}>@{profile.username}</Text>
            ) : null}
            <View style={[styles.role, { backgroundColor: colors.accent }]}>
              <Text style={[text.xs, font.semibold, { color: colors.accentForeground }]}>
                {ROLE_LABELS[profile.role] ?? ROLE_LABELS.user}
              </Text>
            </View>
          </View>
        </View>

        {profile.bio ? (
          <Text style={[text.base, { color: colors.foreground }]}>{profile.bio}</Text>
        ) : null}

        <View style={styles.meta}>
          {profile.location ? (
            <View
              accessible
              accessibilityLabel={`Nơi ở: ${profile.location}`}
              style={styles.metaItem}
            >
              <MapPin size={16} color={colors.mutedForeground} strokeWidth={1.75} />
              <Text style={[text.sm, font.medium, styles.shrink, { color: colors.foreground }]}>
                {profile.location}
              </Text>
            </View>
          ) : null}
          <MetaText label="Tham gia" value={formatDate(profile.createdAt)} />
          <MetaText value={numberFormat.format(profile.postCount)} label="bài viết" after />
          <MetaText value={numberFormat.format(profile.friendCount)} label="bạn bè" after />
        </View>

        {actions}
      </View>
    </GlassPanel>
  );
}

/** Một mục số liệu: chữ `muted-foreground`, giá trị đậm `foreground`; `after` đặt nhãn sau giá trị ("12 bài viết"). */
function MetaText({
  label,
  value,
  after = false,
}: {
  label: string;
  value: string;
  after?: boolean;
}) {
  const { colors } = useTheme();
  const valueText = <Text style={[font.medium, { color: colors.foreground }]}>{value}</Text>;
  return (
    <Text style={[text.sm, { color: colors.mutedForeground }]}>
      {after ? (
        <>
          {valueText} {label}
        </>
      ) : (
        <>
          {label} {valueText}
        </>
      )}
    </Text>
  );
}

const styles = StyleSheet.create({
  panel: { overflow: "hidden" },
  cover: { aspectRatio: 3, overflow: "hidden" },
  more: {
    position: "absolute",
    top: space[2],
    right: space[2],
    width: 44,
    height: 44,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  body: { paddingHorizontal: space[4], paddingBottom: space[4], gap: space[3] },
  avatar: {
    marginTop: -AVATAR_SIZE / 2,
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: radius.full,
    borderWidth: 4,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  names: { gap: space[1] },
  handleRow: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: space[2] },
  role: {
    minHeight: 24,
    justifyContent: "center",
    paddingHorizontal: 10,
    borderRadius: radius.full,
  },
  meta: { flexDirection: "row", flexWrap: "wrap", columnGap: space[4], rowGap: space[1] },
  metaItem: { flexDirection: "row", alignItems: "center", gap: space[1], maxWidth: "100%" },
  shrink: { flexShrink: 1 },
});
