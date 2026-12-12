import { LockIcon } from "@solar-icons/react-native/linear/lock";
import { router } from "expo-router";
import { Alert, Text, View } from "react-native";

import { Headline } from "@/components/Headline";
import { LambSays } from "@/components/LambSays";
import { ScreenView } from "@/components/Screen";
import { SignInButton } from "@/components/SignInButton";
import { TextLink } from "@/components/TextLink";
import { TopBar } from "@/components/TopBar";
import { useThemeColor } from "@/hooks/useThemeColor";

const comingSoon = () =>
  Alert.alert("Coming soon", "Apple and Google sign-in arrive with the API.");

// Figma 1.6 · Create your account
export default function CreateAccountScreen() {
  const ink = useThemeColor("text-primary");

  return (
    <ScreenView
      footer={
        <>
          <Text className="text-center font-sans text-caption text-text-secondary">
            {"By continuing you agree to Lamba's "}
            <Text className="text-text-primary underline">
              Terms of Service
            </Text>{" "}
            and{" "}
            <Text className="text-text-primary underline">Privacy Policy</Text>.
          </Text>
          <Text className="text-center font-sans-semibold text-[13px] text-text-primary">
            Already have an account?{" "}
            <TextLink onPress={() => router.push("/sign-in")}>Sign in</TextLink>
          </Text>
        </>
      }
    >
      <TopBar step={4} />

      <LambSays pose="happy">{"Let's keep your streak safe!"}</LambSays>

      <Headline highlight="streak">Save your</Headline>
      <Text className="font-sans text-body-m text-text-secondary">
        Create a free account so your streak, journal and circles are backed up
        and follow you to a new phone.
      </Text>

      <View className="gap-3 pt-xs">
        <SignInButton provider="apple" onPress={comingSoon} />
        <SignInButton provider="google" onPress={comingSoon} />
        <SignInButton
          provider="email"
          onPress={() => router.push("/sign-up-email")}
        />
      </View>

      <View className="flex-row items-center gap-sm rounded-sm bg-chip-green-bg px-md py-sm">
        <LockIcon size={18} color={ink} />
        <Text className="flex-1 font-sans text-caption text-text-primary">
          Your journal is encrypted on your phone before it syncs.
        </Text>
      </View>
    </ScreenView>
  );
}
