import { CloudXIcon } from "@solar-icons/react-native/linear/cloud-x";
import { MoonStarsIcon } from "@solar-icons/react-native/linear/moon-stars";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { useThemeColor } from "@/hooks/useThemeColor";
import { useSync } from "@/stores/sync";

// no internet pill
export function OfflinePill() {
  const onDark = useThemeColor("text-on-dark");

  return (
    <Pressable
      onPress={() => router.push("/offline")}
      accessibilityRole="button"
      accessibilityLabel="No internet connection. See what still works"
      className="h-10 flex-row items-center gap-sm rounded-[20px] bg-brand-ink px-md active:opacity-80"
    >
      <MoonStarsIcon size={20} color={onDark} />
      <Text className="font-sans-semibold text-[14px] text-text-on-dark">No internet connection</Text>
    </Pressable>
  );
}

// time like 7:42 am
function clockTime(ms: number) {
  return new Date(ms).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

// offline banner on a circle board
export function BoardOfflineBanner() {
  const onDark = useThemeColor("text-on-dark");
  const lastSyncedAt = useSync((s) => s.lastSyncedAt);

  return (
    <View
      accessibilityRole="alert"
      className="flex-row items-center gap-sm rounded-[16px] bg-brand-ink px-md py-3"
    >
      <CloudXIcon size={22} color={onDark} />
      <View className="flex-1 gap-0.5">
        <Text className="font-sans-semibold text-[13px] leading-[17px] text-text-on-dark">
          {"Board may be out of date. We'll sync when you're back online."}
        </Text>
        {lastSyncedAt ? (
          <Text className="font-sans text-caption text-text-on-dark">Last synced {clockTime(lastSyncedAt)}</Text>
        ) : null}
      </View>
    </View>
  );
}
