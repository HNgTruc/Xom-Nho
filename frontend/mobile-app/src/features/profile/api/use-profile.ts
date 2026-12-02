import { useQuery } from "@tanstack/react-query";
import { isApiError } from "@xom-nho/api/api-client";
import { PROFILE_QUERY_KEY } from "@/features/posts/api/invalidate-post-lists";
import { api } from "@/lib/api";

/** Hồ sơ công khai (`GET /users/:username`). Không có người này (404) thì không thử lại. */
export function useProfile(username: string | null | undefined) {
  return useQuery({
    queryKey: [...PROFILE_QUERY_KEY, username],
    enabled: Boolean(username),
    queryFn: async ({ signal }) => (await api.users.get(username!, signal)).data,
    retry: (count, error) => !(isApiError(error) && error.status === 404) && count < 2,
  });
}
