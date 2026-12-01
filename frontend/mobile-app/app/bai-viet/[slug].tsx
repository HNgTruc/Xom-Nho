import { useLocalSearchParams } from "expo-router";
import { PostDetailScreen } from "@/features/posts/components/post-detail-screen";

export default function PostDetailRoute() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  return <PostDetailScreen slug={slug ?? ""} />;
}
