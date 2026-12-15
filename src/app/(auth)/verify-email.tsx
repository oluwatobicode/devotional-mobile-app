import { LetterIcon } from "@solar-icons/react-native/linear/letter";
import { router } from "expo-router";
import { Alert, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { Lamb } from "@/components/Lamb";
import { ScreenView } from "@/components/Screen";
import { TextLink } from "@/components/TextLink";
import { TopBar } from "@/components/TopBar";
import { useResendVerifyEmail } from "@/hooks/auth/useVerifyEmail";
import { useThemeColor } from "@/hooks/useThemeColor";
import { apiMessage } from "@/lib/apiMessage";
import { useAuth } from "@/stores/auth";
import { useOnboarding } from "@/stores/onboarding";
import { usePreferences } from "@/stores/preferences";

// verify-email page
export default function VerifyEmailScreen() {
  const pendingUser = useOnboarding((s) => s.pendingUser);
  const resetOnboarding = useOnboarding((s) => s.reset);
  const tracks = useOnboarding((s) => s.tracks);
  const quietTime = useOnboarding((s) => s.quietTime);
  const setPlan = usePreferences((s) => s.setPlan);
  const setUser = useAuth((s) => s.setUser);
  const ink = useThemeColor("text-primary");
  const resendLink = useResendVerifyEmail();

  // resend the verify link
  const resend = () => {
    if (resendLink.isPending) return;
    resendLink.mutate(undefined, {
      onSuccess: () => Alert.alert("Sent", `We sent a new link to ${pendingUser?.email ?? "your email"}.`),
      onError: (error) => Alert.alert("Couldn't send it", apiMessage(error)),
    });
  };

  // finish onboarding
  const finish = () => {
    if (!pendingUser) return router.replace("/create-account");
    setPlan(tracks, quietTime);
    setUser(pendingUser);
    resetOnboarding();
    router.replace("/");
  };

  return (
    <ScreenView
      footer={
        <>
          <Button label="Continue" onPress={finish} />
          <Text className="text-center font-sans-semibold text-[13px] text-text-primary">
            Wrong email?{" "}
            <TextLink onPress={() => router.back()}>Change it</TextLink>
          </Text>
        </>
      }
    >
      <TopBar variant="close" right="You can do this later" onPress={finish} />

      <View className="items-center pt-sm">
        <Lamb pose="bookworm" height={170} />
      </View>

      <Text
        accessibilityRole="header"
        className="text-center font-display-bold text-heading-m text-text-primary"
      >
        Confirm your email so you never lose your streak
      </Text>
      <Text className="text-center font-sans text-body-m text-text-secondary">
        We sent a link to {pendingUser?.email ?? "your email"}. Tap it whenever
        you are ready. You can keep going now.
      </Text>

      <View className="flex-row items-center gap-3 rounded-md bg-bg-card px-md py-3">
        <LetterIcon size={22} color={ink} />
        <View className="flex-1 gap-0.5">
          <Text className="font-sans-semibold text-label-m text-text-primary">
            {"Didn't get it?"}
          </Text>
          <Text className="font-sans text-caption text-text-secondary">
            Check spam, or send it again.
          </Text>
        </View>
        <TextLink onPress={resend}>{resendLink.isPending ? "Sending…" : "Resend"}</TextLink>
      </View>
    </ScreenView>
  );
}
