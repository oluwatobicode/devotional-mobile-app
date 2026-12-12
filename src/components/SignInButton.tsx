import { LetterIcon } from "@solar-icons/react-native/linear/letter";
import { Image } from "expo-image";
import { useColorScheme } from "nativewind";
import { Pressable, Text } from "react-native";

import { useThemeColor } from "@/hooks/useThemeColor";

type Provider = "apple" | "google" | "email";

const styles = {
  apple: {
    box: "bg-brand-ext-apple-black",
    text: "text-brand-ext-apple-fg",
    label: "Continue with Apple",
  },
  google: {
    box: "bg-brand-ext-google-bg border border-brand-ext-google-border",
    text: "text-brand-ext-google-text",
    label: "Continue with Google",
  },
  email: {
    box: "bg-bg-card border-[1.5px] border-border-default",
    text: "text-text-primary",
    label: "Continue with email",
  },
};

/**
 * Social sign-in buttons (Figma "Sign-in button").
 * Apple: black on light, white on dark (Apple's rules). Google logo is never recoloured.
 */
export function SignInButton({ provider, onPress }: { provider: Provider; onPress: () => void }) {
  const { colorScheme } = useColorScheme();
  const ink = useThemeColor("text-primary");
  const { box, text, label } = styles[provider];

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      className={`h-14 w-full flex-row items-center justify-center gap-sm rounded-full px-xl active:opacity-80 ${box}`}
    >
      {provider === "apple" ? (
        <Image
          source={
            colorScheme === "dark"
              ? require("@/assets/brand/apple.svg")
              : require("@/assets/brand/apple-white.svg")
          }
          style={{ width: 20, height: 20 }}
          accessible={false}
        />
      ) : null}
      {provider === "google" ? (
        <Image
          source={require("@/assets/brand/google.svg")}
          style={{ width: 20, height: 20 }}
          accessible={false}
        />
      ) : null}
      {provider === "email" ? <LetterIcon size={20} color={ink} /> : null}

      <Text className={`font-sans-semibold text-[17px] ${text}`}>{label}</Text>
    </Pressable>
  );
}
