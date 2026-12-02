import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ERROR_MESSAGES, POST_MESSAGES, type PostDetail, updatePostSchema } from "@xom-nho/api";
import { isApiError } from "@xom-nho/api/api-client";
import { usePreventRemove, useRouter } from "expo-router";
import { FileQuestion, Lock } from "lucide-react-native";
import { type ReactNode, useEffect, useRef } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BackButton } from "@/components/back-button";
import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { useMe } from "@/features/auth";
import { FEED_QUERY_KEY } from "@/features/posts/api/use-feed";
import { useCategories } from "@/features/posts/api/use-categories";
import { postDetailQueryKey } from "@/features/posts/components/post-detail-screen";
import { api } from "@/lib/api";
import { font, layout, space, text } from "@/theme";
import { useTheme } from "@/theme/use-theme";
import { usePostEditor } from "../hooks/use-post-editor";
import { EDITOR_TEXT } from "../lib/editor-text";
import { PostEditorForm } from "./post-editor-form";

/**
 * Màn Sửa bài (`sua-bai/[slug]`, chốt 2026-12-02): đẩy lên trên màn chi tiết, cùng form với tab Viết, nút "Lưu
 * thay đổi" chỉ gửi trường đã đổi (`postChanges` của `@xom-nho/api`). Quay lại (nút, vuốt, nút Back của Android)
 * khi có thay đổi chưa lưu thì hỏi "Bỏ các thay đổi chưa lưu?". Lưu xong: làm mới bài và bảng tin, về màn chi tiết.
 * Bài của người khác: báo không sửa được (backend vẫn chặn bằng 403).
 */
export function EditPostScreen({ slug }: { slug: string }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { me } = useMe();
  const post = useQuery({
    queryKey: postDetailQueryKey(slug),
    enabled: Boolean(slug),
    queryFn: async ({ signal }) => (await api.posts.get(slug, signal)).data,
    retry: (count, error) => !(isApiError(error) && error.status === 404) && count < 2,
  });

  const header = (
    <View style={[styles.topBar, { paddingTop: insets.top + space[2] }]}>
      <BackButton />
      <Text
        accessibilityRole="header"
        style={[text.base, font.semibold, styles.title, { color: colors.foreground }]}
      >
        {POST_MESSAGES.EDIT_TITLE}
      </Text>
      <View style={styles.spacer} />
    </View>
  );

  let body: ReactNode;
  if (post.isPending || !me) {
    body = (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} accessibilityLabel={POST_MESSAGES.LOADING} />
      </View>
    );
  } else if (post.isError) {
    body =
      isApiError(post.error) && post.error.status === 404 ? (
        <EmptyState
          icon={<FileQuestion size={22} color={colors.accentForeground} strokeWidth={2} />}
          title={ERROR_MESSAGES.NOT_FOUND}
        />
      ) : (
        <ErrorState
          message={POST_MESSAGES.LOAD_FAILED}
          onRetry={() => void post.refetch()}
          retrying={post.isFetching}
        />
      );
  } else if (post.data.author.id !== me.id) {
    body = (
      <EmptyState
        icon={<Lock size={22} color={colors.accentForeground} strokeWidth={2} />}
        title={POST_MESSAGES.NOT_OWNER}
      />
    );
  } else {
    return <EditPostBody post={post.data} author={me} header={header} />;
  }

  return (
    <View style={styles.screen}>
      {header}
      <View style={styles.padded}>{body}</View>
    </View>
  );
}

function EditPostBody({
  post,
  author,
  header,
}: {
  post: PostDetail;
  author: { name: string; avatarId: string | null; image: string | null };
  header: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const queryClient = useQueryClient();
  const categories = useCategories();
  const editor = usePostEditor({ title: "", content: "", category: "", mediaIds: [] });
  const loaded = useRef(false);

  useEffect(() => {
    if (loaded.current) return;
    loaded.current = true;
    editor.load(post);
  }, [editor, post]);

  const disablePrevention = usePreventRemove(editor.dirty && !editor.pending, ({ repeat }) => {
    Alert.alert(POST_MESSAGES.DISCARD_EDIT_CONFIRM, undefined, [
      { text: EDITOR_TEXT.DISCARD_EDIT_KEEP, style: "cancel" },
      { text: EDITOR_TEXT.DISCARD_EDIT_BUTTON, style: "destructive", onPress: repeat },
    ]);
  });

  async function save() {
    const updated = await editor.submit(
      () => updatePostSchema.safeParse(editor.changes),
      (data) => api.posts.update(post.id, data),
    );
    if (!updated) return;
    queryClient.setQueryData(postDetailQueryKey(post.slug), updated.data);
    void queryClient.invalidateQueries({ queryKey: FEED_QUERY_KEY });
    // Đã lưu: rời màn không hỏi lại
    disablePrevention();
    if (router.canGoBack()) router.back();
    else router.replace({ pathname: "/bai-viet/[slug]", params: { slug: post.slug } });
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      {header}
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + space[6] }]}
      >
        <PostEditorForm
          editor={editor}
          author={author}
          categories={categories}
          submitLabel={POST_MESSAGES.SAVE}
          onSubmit={() => void save()}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: space[2],
    paddingHorizontal: layout.gutter.phone,
    paddingBottom: space[2],
  },
  title: { flex: 1, textAlign: "center" },
  spacer: { width: 44 },
  center: { minHeight: 200, alignItems: "center", justifyContent: "center" },
  padded: { paddingHorizontal: layout.gutter.phone, paddingTop: space[3] },
  content: { paddingHorizontal: layout.gutter.phone, paddingTop: space[1] },
});
