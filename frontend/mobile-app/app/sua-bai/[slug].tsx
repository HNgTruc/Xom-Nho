import { useLocalSearchParams } from "expo-router";
import { EditPostScreen } from "@/features/editor/components/edit-post-screen";

export default function EditPostRoute() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  return <EditPostScreen slug={slug ?? ""} />;
}
