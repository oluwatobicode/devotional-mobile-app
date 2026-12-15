import { useMutation } from "@tanstack/react-query";

import { api } from "@/api/axiosinstance";
import { endLocalSession } from "@/api/queryClient";

// email a password reset link
export function useForgotPassword() {
  return useMutation({
    mutationFn: (input: { email: string }) =>
      api.post<{ ok: true }>("/auth/forgot-password", input),
  });
}

// set a new password from the link
export function useResetPassword() {
  return useMutation({
    mutationFn: (input: { token: string; password: string }) =>
      api.post<{ ok: true }>("/auth/reset-password", input),
    onSuccess: () => endLocalSession(),
  });
}
