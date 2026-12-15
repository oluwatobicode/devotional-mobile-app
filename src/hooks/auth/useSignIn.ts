import { useMutation } from "@tanstack/react-query";

import { api } from "@/api/axiosinstance";
import { saveTokens } from "@/api/tokens";
import { TIME_ZONE } from "@/lib/dates";
import type { AuthResult } from "@/types/api";

// save tokens and return the user
export async function keepSession(result: AuthResult) {
  await saveTokens(result);
  return result.user;
}

type SignInInput = { email: string; password: string };

// sign-in with email
export function useSignIn() {
  return useMutation({
    mutationFn: async (input: SignInInput) =>
      keepSession(await api.post<AuthResult>("/auth/sign-in", input)),
  });
}

type SignUpInput = { name: string; email: string; password: string };

// create the account and keep the tokens
export function useSignUp() {
  return useMutation({
    mutationFn: async ({ name, email, password }: SignUpInput) =>
      keepSession(
        await api.post<AuthResult>("/auth/sign-up", {
          name: name.trim(),
          email,
          password,
          timezone: TIME_ZONE,
        }),
      ),
  });
}
