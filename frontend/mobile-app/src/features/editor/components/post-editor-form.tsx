import { type Category, COMPOSER_MESSAGES } from "@xom-nho/api";
import { Camera, ImagePlus, Images } from "lucide-react-native";
import { type ReactNode, useState } from "react";
import { Alert, StyleSheet, Text, View } from "react-native";
import { ActionSheet } from "@/components/action-sheet";
import { AppButton } from "@/components/app-button";
import { Avatar } from "@/components/avatar";
import { GlassPanel } from "@/components/glass";
import { TextField } from "@/components/text-field";
import { font, space, text } from "@/theme";
import { useTheme } from "@/theme/use-theme";
import { useMediaPicker } from "../hooks/use-media-picker";
import type { PostEditor } from "../hooks/use-post-editor";
import { EDITOR_TEXT } from "../lib/editor-text";
import { CategoryPicker } from "./category-picker";
import { MediaTiles } from "./media-tiles";

type CategoriesState = {
  data: Category[] | undefined;
  isPending: boolean;
  isError: boolean;
  refetch: () => unknown;
};

/**
 * Form soạn bài dùng chung cho tab Viết và màn Sửa bài (docs/tinh-nang.md mục 2.3, bản demo "Viết bài"): một tấm
 * `glass-strong` có dòng tác giả, tiêu đề (không bắt buộc), nội dung, lưới ảnh/video, nút "Ảnh/Video" (bảng chọn:
 * thư viện hay chụp ảnh), hàng chip danh mục, lỗi chung và nút gửi. `footer` là nút phụ dưới nút gửi (Bỏ bài).
 */
export function PostEditorForm({
  editor,
  author,
  categories,
  submitLabel,
  onSubmit,
  footer,
}: {
  editor: PostEditor;
  author: { name: string; avatarId: string | null; image: string | null };
  categories: CategoriesState;
  submitLabel: string;
  onSubmit: () => void;
  footer?: ReactNode;
}) {
  const { colors } = useTheme();
  const picker = useMediaPicker();
  const [sourceOpen, setSourceOpen] = useState(false);

  function openSources() {
    if (editor.room <= 0) {
      editor.reportFull();
      return;
    }
    setSourceOpen(true);
  }

  async function pick(source: "library" | "camera") {
    try {
      const assets =
        source === "library" ? await picker.fromLibrary(editor.room) : await picker.fromCamera();
      editor.addAssets(assets);
    } catch {
      Alert.alert(EDITOR_TEXT.PICK_FAILED);
    }
  }

  return (
    <GlassPanel strength="strong" style={styles.panel}>
      <View style={styles.author}>
        <Avatar user={author} size={40} self />
        <View style={styles.authorText}>
          <Text style={[text.base, font.semibold, { color: colors.foreground }]}>
            {author.name}
          </Text>
          <Text style={[text.sm, { color: colors.mutedForeground }]}>
            {EDITOR_TEXT.AUTHOR_HINT}
          </Text>
        </View>
      </View>

      <TextField
        label={`${EDITOR_TEXT.TITLE_LABEL} ${EDITOR_TEXT.TITLE_OPTIONAL}`}
        value={editor.title}
        onChangeText={editor.setTitle}
        placeholder={EDITOR_TEXT.TITLE_PLACEHOLDER}
        error={editor.errors.title}
        autoCorrect
        autoCapitalize="sentences"
        returnKeyType="next"
      />

      <TextField
        label={COMPOSER_MESSAGES.CONTENT_LABEL}
        value={editor.content}
        onChangeText={editor.setContent}
        placeholder={COMPOSER_MESSAGES.CONTENT_PLACEHOLDER}
        error={editor.errors.content}
        multiline
        autoCorrect
        autoCapitalize="sentences"
        textAlignVertical="top"
        style={styles.content}
      />

      <View style={styles.media}>
        <MediaTiles attachments={editor.attachments} onRemove={editor.removeAttachment} />
        <View style={styles.addMedia}>
          <AppButton
            variant="outline"
            label={COMPOSER_MESSAGES.ADD_MEDIA}
            onPress={openSources}
            icon={<ImagePlus size={20} color={colors.foreground} strokeWidth={2} />}
          />
        </View>
        {editor.errors.mediaIds ? (
          <Text accessibilityLiveRegion="polite" style={[text.sm, { color: colors.destructive }]}>
            {editor.errors.mediaIds}
          </Text>
        ) : (
          <Text style={[text.sm, { color: colors.mutedForeground }]}>
            {COMPOSER_MESSAGES.MEDIA_HINT}
          </Text>
        )}
      </View>

      <CategoryPicker
        categories={categories.data}
        value={editor.category}
        onChange={editor.setCategory}
        error={editor.errors.category}
        isPending={categories.isPending}
        isError={categories.isError}
        onRetry={() => void categories.refetch()}
      />

      <View style={styles.actions}>
        {editor.formError ? (
          <Text
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            style={[text.sm, font.medium, { color: colors.destructive }]}
          >
            {editor.formError}
          </Text>
        ) : null}
        <AppButton label={submitLabel} onPress={onSubmit} loading={editor.pending} />
        {footer}
      </View>

      <ActionSheet
        visible={sourceOpen}
        title={EDITOR_TEXT.MEDIA_SOURCE_TITLE}
        onClose={() => setSourceOpen(false)}
        actions={[
          {
            label: EDITOR_TEXT.FROM_LIBRARY,
            icon: <Images size={20} color={colors.foreground} strokeWidth={2} />,
            onPress: () => void pick("library"),
          },
          {
            label: EDITOR_TEXT.FROM_CAMERA,
            icon: <Camera size={20} color={colors.foreground} strokeWidth={2} />,
            onPress: () => void pick("camera"),
          },
        ]}
      />
    </GlassPanel>
  );
}

const styles = StyleSheet.create({
  panel: { padding: space[4], gap: space[4] },
  author: { flexDirection: "row", alignItems: "center", gap: space[3] },
  authorText: { flex: 1 },
  content: { minHeight: 140 },
  media: { gap: space[2] },
  addMedia: { alignSelf: "flex-start" },
  actions: { gap: space[3] },
});
