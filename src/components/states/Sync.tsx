import { CheckCircleIcon } from "@solar-icons/react-native/bold/check-circle";
import { RestartIcon } from "@solar-icons/react-native/linear/restart";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";
import Animated, { FadeInDown, FadeOutDown } from "react-native-reanimated";

import { useThemeColor } from "@/hooks/useThemeColor";
import { useSync } from "@/stores/sync";

// Figma 11.15 · Sync. Both pieces read the `useSync` store (src/stores/sync.ts), so the
// future sync code only has to call startSync() / finishSync(count).

/** Small "Syncing..." pill for screen headers. Renders nothing when not syncing. */
export function SyncingIndicator() {
  const syncing = useSync((s) => s.syncing);
  const green = useThemeColor("brand-green");

  if (!syncing) return null;

  return (
    <View
      accessible
      accessibilityLabel="Syncing"
      accessibilityLiveRegion="polite"
      className="flex-row items-center gap-xs rounded-full bg-bg-card px-3 py-[7px]"
    >
      <RestartIcon size={16} color={green} />
      <Text className="font-sans-semibold text-[13px] text-brand-green">Syncing...</Text>
    </View>
  );
}

/**
 * Dark toast 14px above the floating tab bar, e.g. "Synced 3 offline activities · View".
 * TabScreen renders it (passing `bottom`), so it shows on all four tabs. It hides itself after a few seconds.
 */
export function SyncToast({ bottom }: { bottom: number }) {
  const toast = useSync((s) => s.toast);
  const hideToast = useSync((s) => s.hideToast);
  const teal = useThemeColor("accent-teal");

  if (!toast) return null;
  const { action } = toast;

  return (
    <Animated.View
      entering={FadeInDown}
      exiting={FadeOutDown}
      accessibilityLiveRegion="polite"
      className="absolute left-[18px] right-[18px] flex-row items-center gap-sm rounded-[16px] bg-brand-ink px-4 py-md"
      style={{ bottom }}
    >
      <CheckCircleIcon size={22} color={teal} />
      <Text className="flex-1 font-sans-semibold text-label-m text-text-on-dark">{toast.message}</Text>
      {action ? (
        <Pressable
          onPress={() => {
            hideToast();
            router.push(action.href as never);
          }}
          hitSlop={10}
          accessibilityRole="button"
          className="active:opacity-60"
        >
          <Text className="font-sans-semibold text-[13px] text-accent-teal">{action.label}</Text>
        </Pressable>
      ) : null}
    </Animated.View>
  );
}
