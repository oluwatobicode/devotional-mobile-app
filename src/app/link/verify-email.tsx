import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef } from "react";
import { ActivityIndicator, Alert, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { Lamb } from "@/components/Lamb";
import { ScreenView } from "@/components/Screen";
import { TopBar } from "@/components/TopBar";
import {
  useResendVerifyEmail,
  useVerifyEmail,
} from "@/hooks/auth/useVerifyEmail";
import { useThemeColor } from "@/hooks/useThemeColor";
import { apiMessage } from "@/lib/apiMessage";
import { useAuth } from "@/stores/auth";

type State =
  { kind: "checking" } | { kind: "done" } | { kind: "failed"; message: string };

// go back or home
const leave = () => (router.canGoBack() ? router.back() : router.replace("/"));

// verify-email link page
export default function VerifyEmailLinkScreen() {
  const { token } = useLocalSearchParams<{ token?: string }>();
  const signedIn = useAuth((s) => s.user !== null);
  const green = useThemeColor("brand-green");
  const verify = useVerifyEmail();
  const resendLink = useResendVerifyEmail();
  const { mutate } = verify;

  const sent = useRef(false);
  useEffect(() => {
    if (sent.current || !token) return;
    sent.current = true;
    mutate(token);
  }, [token, mutate]);

  const state: State = !token
    ? {
        kind: "failed",
        message:
          "This link isn't complete. Please open it from the email again.",
      }
    : verify.isSuccess
      ? { kind: "done" }
      : verify.isError
        ? { kind: "failed", message: apiMessage(verify.error) }
        : { kind: "checking" };

  // resend the verify link
  const resend = () =>
    resendLink.mutate(undefined, {
      onSuccess: () =>
        Alert.alert("Sent", "We sent you a new link. It works for 24 hours."),
      onError: (error) => Alert.alert("Couldn't send it", apiMessage(error)),
    });

  return (
    <ScreenView
      footer={
        state.kind === "checking" ? null : state.kind === "failed" &&
          signedIn ? (
          <Button
            label="Send a new link"
            loading={resendLink.isPending}
            onPress={resend}
          />
        ) : (
          <Button label="Continue" onPress={leave} />
        )
      }
    >
      <TopBar variant="close" onPress={leave} />

      <View className="items-center pt-sm">
        <Lamb
          pose={
            state.kind === "failed"
              ? "oops"
              : state.kind === "done"
                ? "party"
                : "waiting"
          }
          height={170}
        />
      </View>

      {state.kind === "checking" ? (
        <View className="items-center gap-sm">
          <ActivityIndicator color={green} />
          <Text className="text-center font-sans text-body-m text-text-secondary">
            Confirming your email…
          </Text>
        </View>
      ) : (
        <>
          <Text
            accessibilityRole="header"
            className="text-center font-display-bold text-heading-m text-text-primary"
          >
            {state.kind === "done"
              ? "Your email is confirmed"
              : "That link didn't work"}
          </Text>
          <Text className="text-center font-sans text-body-m text-text-secondary">
            {state.kind === "done"
              ? "Thank you! Your streak, journal and circles are safe with your account."
              : signedIn
                ? state.message
                : `${state.message} Sign in, then send a new link from the app.`}
          </Text>
        </>
      )}
    </ScreenView>
  );
}
