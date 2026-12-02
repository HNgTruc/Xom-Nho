import { useLocalSearchParams } from "expo-router";
import { UserProfileScreen } from "@/features/profile/components/user-profile-screen";

export default function UserProfileRoute() {
  const { username } = useLocalSearchParams<{ username: string }>();
  return <UserProfileScreen username={username ?? ""} />;
}
