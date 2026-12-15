import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/api/axiosinstance";
import { authKeys } from "@/hooks/auth/useMe";
import { useAuth, type User } from "@/stores/auth";
import { useOnboarding } from "@/stores/onboarding";

// confirm email from the link
export function useVerifyEmail() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (token: string) =>
      (await api.post<{ user: User }>("/auth/verify-email", { token })).user,
    onSuccess: (user) => {
      const auth = useAuth.getState();
      if (auth.user?.id === user.id) auth.setUser(user);
      const onboarding = useOnboarding.getState();
      if (onboarding.pendingUser?.id === user.id)
        onboarding.setPendingUser(user);
      void queryClient.invalidateQueries({ queryKey: authKeys.me });
    },
  });
}

// resend the confirmation link
export function useResendVerifyEmail() {
  return useMutation({
    mutationFn: () => api.post<{ ok: true }>("/auth/verify-email/resend"),
  });
}
