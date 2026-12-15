import { ClockCircleIcon } from "@solar-icons/react-native/linear/clock-circle";
import { LetterIcon } from "@solar-icons/react-native/linear/letter";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, Linking, Platform, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { Lamb } from "@/components/Lamb";
import { ScreenView } from "@/components/Screen";
import { TextLink } from "@/components/TextLink";
import { TopBar } from "@/components/TopBar";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useForgotPassword } from "@/hooks/auth/usePasswordReset";
import { apiMessage } from "@/lib/apiMessage";

const RESEND_AFTER = 45;

// check-email page
export default function CheckEmailScreen() {
  const { email = "" } = useLocalSearchParams<{ email?: string }>();
  const [seconds, setSeconds] = useState(RESEND_AFTER);
  const secondary = useThemeColor("text-secondary");
  const forgotPassword = useForgotPassword();

  useEffect(() => {
    if (seconds === 0) return;
    const id = setTimeout(() => setSeconds(seconds - 1), 1000);
    return () => clearTimeout(id);
  }, [seconds]);

  // resend the reset link
  const resend = () =>
    forgotPassword.mutate(
      { email },
      {
        onSuccess: () => setSeconds(RESEND_AFTER),
        onError: (error) => Alert.alert("Couldn't send it", apiMessage(error)),
      },
    );

  // open the mail app
  const openMail = () =>
    Linking.openURL(Platform.OS === "ios" ? "message://" : "mailto:").catch(() =>
      Alert.alert("No email app found", "Open your email and tap the link we sent."),
    );

  return (
    <ScreenView
      footer={
        <>
          <Button
            label="Open email app"
            onPress={openMail}
          />
          <View className="flex-row items-center justify-center gap-xs">
            {seconds > 0 ? (
              <>
                <ClockCircleIcon size={16} color={secondary} />
                <Text className="font-sans-semibold text-[13px] text-text-secondary">
                  Resend in 0:{String(seconds).padStart(2, "0")}
                </Text>
              </>
            ) : (
              <TextLink onPress={resend}>Resend link</TextLink>
            )}
          </View>
        </>
      }
    >
      <TopBar variant="close" onPress={() => router.dismissTo("/sign-in")} />

      <View className="items-center pt-5">
        <Lamb pose="waiting" height={180} />
      </View>

      <Text
        accessibilityRole="header"
        className="text-center font-display text-display-l text-text-primary"
      >
        Check your email
      </Text>
      <Text className="text-center font-sans text-body-m text-text-secondary">
        We sent a reset link to {email || "your email"}. It works for 1
        hour.
      </Text>

      <View className="flex-row items-center gap-sm rounded-sm bg-bg-muted px-md py-sm">
        <LetterIcon size={18} color={secondary} />
        <Text className="flex-1 font-sans text-caption text-text-secondary">
          {"Can't find it? Check spam or promotions."}
        </Text>
      </View>
    </ScreenView>
  );
}
