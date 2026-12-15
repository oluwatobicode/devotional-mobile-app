import { useQuery } from "@tanstack/react-query";

import { api } from "@/api/axiosinstance";
import { useAuth } from "@/stores/auth";
import type { MeResponse } from "@/types/api";

export const authKeys = {
  me: ["auth", "me"] as const,
};

// load the current user
async function fetchMe(): Promise<MeResponse> {
  const me = await api.get<MeResponse>("/me");
  if (useAuth.getState().user) useAuth.getState().setUser(me.user);
  return me;
}

// current user, when signed in
export function useMe() {
  const signedIn = useAuth((s) => s.user !== null);
  return useQuery({
    queryKey: authKeys.me,
    queryFn: fetchMe,
    enabled: signedIn,
    staleTime: 5 * 60_000,
  });
}

// sign-in methods linked to the account
export function useSignInMethods() {
  return useMe().data?.signInMethods;
}
