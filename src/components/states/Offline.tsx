import { CloudXIcon } from "@solar-icons/react-native/linear/cloud-x";
import { MoonStarsIcon } from "@solar-icons/react-native/linear/moon-stars";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { useThemeColor } from "@/hooks/useThemeColor";
import { useSync } from "@/stores/sync";

/**
 * Dark "No internet connection" pill (top of Figma 11.2). Shown on Today and Library while
 * offline; tap it to see what still works (the full 11.2 screen).
 */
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

/** "7:42 AM" */
function clockTime(ms: number) {
  return new Date(ms).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

/** Figma 11.14 · Offline banner on a circle board: the board may be out of date. */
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
        {/* Nothing has synced yet (no backend), so this line only appears once a sync has run. */}
        {lastSyncedAt ? (
          <Text className="font-sans text-caption text-text-on-dark">Last synced {clockTime(lastSyncedAt)}</Text>
        ) : null}
      </View>
    </View>
  );
}
