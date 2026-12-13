import { FireIcon } from "@solar-icons/react-native/bold/fire";
import { CloseCircleIcon } from "@solar-icons/react-native/linear/close-circle";
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { Platform, Pressable, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { Headline } from "@/components/Headline";
import { Lamb } from "@/components/Lamb";
import { ScreenView } from "@/components/Screen";
import { TextLink } from "@/components/TextLink";
import { useThemeColor } from "@/hooks/useThemeColor";

// Apps can't add a widget for you, so "Show me how" opens the phone maker's short guide.
const HOW_TO = Platform.select({
  ios: "https://support.apple.com/en-us/118610",
  default: "https://support.google.com/android/answer/9450271",
});

const STEPS = [
  "Long-press an empty spot on your home screen",
  "Tap + (or Widgets on Android)",
  'Search "Lamba" and pick a size',
];

// Figma 2.5 · Widget prompt. Explains how to add the home screen widget (Figma 9).
export default function WidgetPromptScreen() {
  const ink = useThemeColor("text-primary");
  const flame = useThemeColor("deco-flame");

  return (
    <ScreenView
      footer={
        <>
          <Button label="Show me how" onPress={() => WebBrowser.openBrowserAsync(HOW_TO)} />
          <Text className="text-center">
            <TextLink tone="ink" size={14} onPress={() => router.back()}>
              Maybe later
            </TextLink>
          </Text>
        </>
      }
    >
      <View className="-my-2 h-11 flex-row">
        <Pressable
          onPress={() => router.back()}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Close"
          className="active:opacity-60"
        >
          <CloseCircleIcon size={26} color={ink} />
        </Pressable>
      </View>

      {/* A home screen with the small Lamba widget on it. Decorative: the steps say it all. */}
      <View
        className="gap-md overflow-hidden rounded-lg bg-brand-green-fill p-lg"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <View className="flex-row gap-md">
          <View className="size-[150px] gap-[4px] rounded-[22px] bg-bg-card p-[12px]">
            <View className="flex-row items-center gap-[4px]">
              <FireIcon size={18} color={flame} />
              <Text className="flex-1 font-display-bold text-heading-m text-text-primary">12</Text>
              <Lamb pose="happy" height={44} decorative />
            </View>
            <Text className="font-sans-semibold text-[13px] leading-[17px] text-text-primary">Genesis 4</Text>
            <Text className="font-sans text-caption text-text-secondary">Prayer · 15 min</Text>
            <Text className="font-sans-semibold text-caption text-text-warn">Not yet today</Text>
          </View>
          <View className="flex-1 gap-md">
            {[0, 1].map((row) => (
              <View key={row} className="flex-row gap-md">
                <View className="size-[60px] rounded-[14px] bg-alpha-white-30" />
                <View className="size-[60px] rounded-[14px] bg-alpha-white-30" />
              </View>
            ))}
          </View>
        </View>
        <View className="flex-row justify-between rounded-[22px] bg-alpha-white-18 px-md py-sm">
          {[0, 1, 2, 3].map((i) => (
            <View key={i} className="size-[52px] rounded-[14px] bg-alpha-white-30" />
          ))}
        </View>
      </View>

      <Headline highlight="Lamba widget">Add the</Headline>
      <Text className="font-sans text-body-m text-text-secondary">
        See your streak and today&apos;s plan without opening the app.
      </Text>

      <View className="gap-[8px]">
        {STEPS.map((step, i) => (
          <View key={step} className="flex-row items-center gap-sm">
            <View className="size-6 items-center justify-center rounded-sm bg-brand-ink">
              <Text className="font-sans-bold text-caption text-text-on-dark">{i + 1}</Text>
            </View>
            <Text className="flex-1 font-sans text-body-m text-text-primary">{step}</Text>
          </View>
        ))}
      </View>
    </ScreenView>
  );
}
