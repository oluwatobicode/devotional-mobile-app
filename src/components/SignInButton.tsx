import { LetterIcon } from "@solar-icons/react-native/linear/letter";
import { Image } from "expo-image";
import { useColorScheme } from "nativewind";
import { ActivityIndicator, Pressable, Text } from "react-native";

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

// sign-in button for apple, google or email
export function SignInButton({
  provider,
  onPress,
  loading = false,
  disabled = false,
}: {
  provider: Provider;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
}) {
  const { colorScheme } = useColorScheme();
  const ink = useThemeColor("text-primary");
  const { box, text, label } = styles[provider];
  const appleInk = colorScheme === "dark" ? "#000000" : "#FFFFFF";

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      className={`h-14 w-full flex-row items-center justify-center gap-sm rounded-full px-xl active:opacity-80 ${box} ${
        disabled && !loading ? "opacity-50" : ""
      }`}
    >
      {loading ? <ActivityIndicator color={provider === "apple" ? appleInk : ink} /> : null}
      {!loading && provider === "apple" ? (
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
      {!loading && provider === "google" ? (
        <Image
          source={require("@/assets/brand/google.svg")}
          style={{ width: 20, height: 20 }}
          accessible={false}
        />
      ) : null}
      {!loading && provider === "email" ? <LetterIcon size={20} color={ink} /> : null}

      <Text className={`font-sans-semibold text-[17px] ${text}`}>{label}</Text>
    </Pressable>
  );
}
