import { BookBookmarkIcon } from "@solar-icons/react-native/linear/book-bookmark";
import { NotebookIcon } from "@solar-icons/react-native/linear/notebook";
import { StopwatchIcon } from "@solar-icons/react-native/linear/stopwatch";
import { CheckCircleIcon } from "@solar-icons/react-native/bold/check-circle";
import { getNetworkStateAsync } from "expo-network";
import { type Href, router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/Button";
import { Lamb } from "@/components/Lamb";
import { OfflinePill } from "@/components/states/Offline";
import { useThemeColor } from "@/hooks/useThemeColor";
import { chapterHref } from "@/lib/bible";
import { useBible } from "@/stores/bible";

type Feature = {
  icon: React.ComponentType<{ size?: number; color?: string }>;
  title: string;
  detail: string;
  href: Href;
};

// Figma 11.2 · Offline. Opened from the "No internet connection" pill on Today / Library.
export default function OfflineScreen() {
  const insets = useSafeAreaInsets();
  const reading = useBible((s) => s.current);
  const [stillOffline, setStillOffline] = useState(false);

  // The whole KJV ships inside the app, so every chapter works offline (Figma says
  // "Genesis 1–3", but here all of it is on the phone).
  const features: Feature[] = [
    { icon: BookBookmarkIcon, title: "Bible chapters", detail: "The whole Bible is on your phone", href: chapterHref(reading) },
    { icon: NotebookIcon, title: "Prayer journal", detail: "Saves on your phone, syncs later", href: "/prayer/journal" },
    { icon: StopwatchIcon, title: "Prayer timer", detail: "Works without internet", href: "/prayer/session" },
  ];

  // Ask the phone again. Back online → close this screen; still offline → say so.
  const tryAgain = async () => {
    const { isConnected, isInternetReachable } = await getNetworkStateAsync();
    if (isConnected !== false && isInternetReachable !== false) {
      if (router.canGoBack()) router.back();
    } else {
      setStillOffline(true);
    }
  };

  return (
    <View className="flex-1 bg-bg-app" style={{ paddingTop: insets.top + 8 }}>
      <ScrollView contentContainerClassName="gap-md px-[18px] pb-xl">
        <OfflinePill />
        <View className="items-center gap-sm pt-6">
          <Lamb pose="sleepy" height={190} decorative />
          <Text accessibilityRole="header" className="text-center font-display text-[30px] leading-[32px] text-text-primary">
            {"You're offline"}
          </Text>
          <Text className="max-w-[310px] text-center font-sans text-[15px] leading-[20px] text-text-secondary">
            {"No connection right now. Lamb is resting too. Here's what still works:"}
          </Text>
        </View>

        <View className="gap-[10px]">
          {features.map((f) => (
            <FeatureRow key={f.title} feature={f} />
          ))}
        </View>

        <Text className="text-center font-sans text-caption text-text-secondary">
          Sermons need internet to play on YouTube.
        </Text>
      </ScrollView>

      <View className="gap-sm px-xl" style={{ paddingBottom: Math.max(insets.bottom, 24) }}>
        {stillOffline ? (
          <Text accessibilityLiveRegion="polite" className="text-center font-sans text-caption text-text-warn">
            Still no connection. Check Wi-Fi or mobile data.
          </Text>
        ) : null}
        <Button label="Try again" onPress={tryAgain} />
      </View>
    </View>
  );
}

function FeatureRow({ feature }: { feature: Feature }) {
  const green = useThemeColor("chip-green-text");
  const ink = useThemeColor("text-primary");
  const { icon: Icon } = feature;

  return (
    <Pressable
      onPress={() => router.push(feature.href)}
      accessibilityRole="button"
      accessibilityLabel={`${feature.title}. ${feature.detail}`}
      className="min-h-[66px] flex-row items-center gap-md rounded-md border-[1.5px] border-border-default bg-bg-card px-[14px] active:opacity-80"
    >
      <View className="size-[42px] items-center justify-center rounded-sm bg-tint-green">
        <Icon size={22} color={green} />
      </View>
      <View className="flex-1 gap-0.5">
        <Text className="font-sans-semibold text-[15px] text-text-primary">{feature.title}</Text>
        <Text className="font-sans text-caption text-text-secondary">{feature.detail}</Text>
      </View>
      <CheckCircleIcon size={22} color={ink} />
    </Pressable>
  );
}
