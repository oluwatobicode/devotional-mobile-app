import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/api/axiosinstance";
import { clearTokens } from "@/api/tokens";
import { authKeys } from "@/hooks/auth/useMe";
import { useAuth, type User } from "@/stores/auth";
import type { Confirmation, MeResponse, ProfileChanges } from "@/types/api";

// update the profile
export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      changes,
      confirm,
    }: {
      changes: ProfileChanges;
      confirm?: Confirmation;
    }) => {
      const proof =
        confirm && "password" in confirm
          ? { currentPassword: confirm.password }
          : confirm;
      return (await api.patch<{ user: User }>("/me", { ...changes, ...proof }))
        .user;
    },
    onSuccess: (user) => {
      useAuth.getState().setUser(user);
      queryClient.setQueryData<MeResponse>(authKeys.me, (me) =>
        me ? { ...me, user } : me,
      );
    },
  });
}

// change the password
export function useChangePassword() {
  return useMutation({
    mutationFn: (input: { currentPassword: string; newPassword: string }) =>
      api.post<{ ok: true }>("/me/password", input),
  });
}

// delete the account
export function useDeleteAccount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (confirm: Confirmation) =>
      api.delete<{ ok: true }>("/me", confirm),
    onSuccess: () => clearTokens(),
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: authKeys.me });
    },
  });
}
