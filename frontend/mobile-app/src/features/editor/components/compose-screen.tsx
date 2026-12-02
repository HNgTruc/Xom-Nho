import { useQueryClient } from "@tanstack/react-query";
import { COMPOSER_MESSAGES, createPostSchema } from "@xom-nho/api";
import { useRouter } from "expo-router";
import { Trash2 } from "lucide-react-native";
import { useEffect } from "react";
import { ActivityIndicator, Alert, StyleSheet, View } from "react-native";
import { AppButton } from "@/components/app-button";
import { ErrorState } from "@/components/error-state";
import { TabScreen } from "@/components/tab-screen";
import { useMe } from "@/features/auth";
import { FEED_QUERY_KEY } from "@/features/posts/api/use-feed";
import { useCategories } from "@/features/posts/api/use-categories";
import { api } from "@/lib/api";
import { useTheme } from "@/theme/use-theme";
import { usePostEditor } from "../hooks/use-post-editor";
import { EDITOR_TEXT } from "../lib/editor-text";
import { PostEditorForm } from "./post-editor-form";

const EMPTY_POST = { title: "", content: "", category: "", mediaIds: [] };

/**
 * Tab Viết (docs/tinh-nang.md mục 2.3; chốt 2026-12-02): form soạn bài trong khung tab thường (header logo, thanh
 * tab vẫn hiện). Chuyển sang tab khác vẫn giữ bài đang viết và file đang tải (tới khi tắt app); nút "Bỏ bài" hỏi
 * lại rồi mới xóa trắng. Đăng xong: xóa trắng, về Trang chủ tab Mới, bảng tin làm mới và cuộn lên đầu, báo "Bài
 * của bạn đã lên xóm." (`posted` trên đường dẫn).
 */
export function ComposeScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { me, isError, refetch } = useMe();
  const categories = useCategories();
  const editor = usePostEditor(EMPTY_POST);
  const firstCategory = categories.data?.[0]?.slug;

  useEffect(() => {
    editor.ensureCategory(firstCategory);
  }, [editor, firstCategory]);

  async function publish() {
    const created = await editor.submit(
      (values) => createPostSchema.safeParse(values),
      (data) => api.posts.create(data),
    );
    if (!created) return;
    editor.reset();
    await queryClient.invalidateQueries({ queryKey: FEED_QUERY_KEY });
    router.navigate({ pathname: "/", params: { posted: created.data.id } });
  }

  function confirmDiscard() {
    Alert.alert(COMPOSER_MESSAGES.DISCARD_CONFIRM, undefined, [
      { text: EDITOR_TEXT.DISCARD_KEEP, style: "cancel" },
      { text: EDITOR_TEXT.DISCARD_CONFIRM_BUTTON, style: "destructive", onPress: editor.reset },
    ]);
  }

  if (!me) {
    return (
      <TabScreen>
        {isError ? (
          <ErrorState
            message="Chưa tải được thông tin của bạn. Bạn thử lại nhé."
            onRetry={() => void refetch()}
          />
        ) : (
          <View style={styles.center}>
            <ActivityIndicator color={colors.primary} accessibilityLabel="Đang tải" />
          </View>
        )}
      </TabScreen>
    );
  }

  return (
    <TabScreen>
      <PostEditorForm
        editor={editor}
        author={me}
        categories={categories}
        submitLabel={COMPOSER_MESSAGES.SUBMIT}
        onSubmit={() => void publish()}
        footer={
          editor.dirty && !editor.pending ? (
            <AppButton
              variant="outline"
              label={EDITOR_TEXT.DISCARD}
              onPress={confirmDiscard}
              icon={<Trash2 size={18} color={colors.foreground} strokeWidth={2} />}
            />
          ) : null
        }
      />
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  center: { minHeight: 200, alignItems: "center", justifyContent: "center" },
});
