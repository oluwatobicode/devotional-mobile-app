import { router } from "expo-router";
import { Text, TextInput, View } from "react-native";

import { Button } from "@/components/Button";
import { Lamb } from "@/components/Lamb";
import { ScreenView } from "@/components/Screen";
import { SpeechBubble } from "@/components/SpeechBubble";
import { TopBar } from "@/components/TopBar";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useOnboarding } from "@/stores/onboarding";

// Figma 1.3 · What's your name?
export default function NameScreen() {
  // Read the name from the store, so it's still there if the user comes back.
  const name = useOnboarding((s) => s.name);
  const setName = useOnboarding((s) => s.setName);

  const placeholder = useThemeColor("text-secondary");
  const green = useThemeColor("brand-green");

  const canContinue = name.trim().length > 0;
  const next = () => {
    if (canContinue) router.push("/what-to-grow");
  };

  return (
    <ScreenView
      footer={
        <Button label="Continue" disabled={!canContinue} onPress={next} />
      }
    >
      <TopBar step={1} />

      <View className="mt-[100px] items-center">
        <SpeechBubble className="mr-md self-end">
          {"Hi! I'm Lamb."}
        </SpeechBubble>

        <View className="mt-md">
          <Lamb pose="hello" height={218} />
        </View>

        <Text
          accessibilityRole="header"
          className="mt-lg text-center font-display text-[30px] leading-[34px] text-text-primary"
        >
          {"What's your name?"}
        </Text>

        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Type your name"
          placeholderTextColor={placeholder}
          selectionColor={green}
          cursorColor={green}
          accessibilityLabel="Your name"
          autoCapitalize="words"
          autoComplete="name"
          textContentType="givenName"
          returnKeyType="next"
          onSubmitEditing={next}
          className="mt-md h-14 w-full rounded-[28px] border-2 border-border-default bg-bg-card px-lg text-center font-sans text-[17px] text-text-primary"
        />
      </View>
    </ScreenView>
  );
}
