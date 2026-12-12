import { ShieldCheckIcon } from "@solar-icons/react-native/linear/shield-check";
import { router } from "expo-router";
import { Text, View } from "react-native";

import { Button } from "@/components/Button";
import { Headline } from "@/components/Headline";
import { LambSays } from "@/components/LambSays";
import { ScreenView } from "@/components/Screen";
import { TimeOption } from "@/components/TimeOption";
import { TopBar } from "@/components/TopBar";
import quietTimes from "@/data/quiet-times.json";
import type { QuietTimeId } from "@/data/types";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useOnboarding } from "@/stores/onboarding";

// Figma 1.5 · Daily reminder
export default function QuietTimeScreen() {
  const quietTime = useOnboarding((s) => s.quietTime);
  const setQuietTime = useOnboarding((s) => s.setQuietTime);
  const ink = useThemeColor("text-primary");

  return (
    <ScreenView
      footer={
        <Button
          label="Let's go!"
          onPress={() => router.push("/create-account")}
        />
      }
    >
      <TopBar step={3} />

      <View className="mt-lg">
        <LambSays pose="sleepy">
          {"I'll give you a gentle nudge. No guilt, promise!"}
        </LambSays>
      </View>

      <Headline highlight="quiet time?">{"When's your"}</Headline>

      <View className="gap-[10px]" accessibilityRole="radiogroup">
        {quietTimes.map((option) => {
          const id = option.id as QuietTimeId;
          return (
            <TimeOption
              key={id}
              option={option}
              selected={quietTime === id}
              onPress={() => setQuietTime(id)}
            />
          );
        })}
      </View>

      <View className="mt-xs flex-row gap-md rounded-[18px] bg-bg-muted p-md">
        <ShieldCheckIcon size={24} color={ink} />
        <Text className="flex-1 font-sans text-[13px] leading-[19px] text-text-primary">
          <Text className="font-sans-bold">Grace days.</Text> Miss a day? You
          get 2 a month and your streak stays safe.
        </Text>
      </View>
    </ScreenView>
  );
}
