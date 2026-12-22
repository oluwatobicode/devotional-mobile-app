import { useMutation } from "@tanstack/react-query";
import { router } from "expo-router";
import { Alert } from "react-native";

import { api } from "@/api/axiosinstance";
import { keepSession } from "@/hooks/auth/useSignIn";
import { apiMessage, isApiError } from "@/lib/apiMessage";
import { TIME_ZONE } from "@/lib/dates";
import { getAppleCredential, getGoogleIdToken } from "@/lib/social";
import { useAuth } from "@/stores/auth";
import { useOnboarding } from "@/stores/onboarding";
import { usePreferences } from "@/stores/preferences";
import type { AppleSignInInput, AuthResult } from "@/types/api";

export type SocialProvider = "google" | "apple";

// sign-in with google
async function googleUser() {
  const idToken = await getGoogleIdToken();
  if (!idToken) return null;
  return keepSession(
    await api.post<AuthResult>("/auth/google", {
      idToken,
      timezone: TIME_ZONE,
    }),
  );
}

// sign-in with apple
async function appleUser() {
  const credential = await getAppleCredential();
  if (!credential) return null;
  const typed = useOnboarding.getState().name.trim();
  const body: AppleSignInInput & { timezone: string } = {
    identityToken: credential.identityToken,
    authorizationCode: credential.authorizationCode ?? undefined,
    name: credential.name ?? (typed || undefined),
    timezone: TIME_ZONE,
  };
  return keepSession(await api.post<AuthResult>("/auth/apple", body));
}

// continue with apple or google
export function useSocialSignIn({ fromOnboarding = false } = {}) {
  return useMutation({
    mutationFn: (provider: SocialProvider) =>
      provider === "google" ? googleUser() : appleUser(),
    onSuccess: (user) => {
      if (!user) return;
      if (fromOnboarding) {
        const { tracks, quietTime, reset } = useOnboarding.getState();
        usePreferences.getState().setPlan(tracks, quietTime);
        reset();
      }
      useAuth.getState().setUser(user);
      router.replace("/");
    },
    onError: (error) => {
      if (isApiError(error, "ACCOUNT_SUSPENDED")) {
        router.navigate("/sign-in");
      } else if (isApiError(error, "ACCOUNT_EXISTS")) {
        Alert.alert("You already have an account", apiMessage(error), [
          { text: "Not now", style: "cancel" },
          {
            text: "Sign in with email",
            onPress: () => router.push("/sign-in"),
          },
        ]);
      } else {
        Alert.alert("Couldn't sign you in", apiMessage(error));
      }
    },
  });
}
