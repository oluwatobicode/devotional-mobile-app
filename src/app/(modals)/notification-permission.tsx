import { BellIcon } from "@solar-icons/react-native/linear/bell";
import { CloseCircleIcon } from "@solar-icons/react-native/linear/close-circle";
import { router } from "expo-router";
import { useState } from "react";
import { Linking, Pressable, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { Headline } from "@/components/Headline";
import { Lamb } from "@/components/Lamb";
import { ScreenView } from "@/components/Screen";
import { TextLink } from "@/components/TextLink";
import quietTimes from "@/data/quiet-times.json";
import type { QuietTimeId } from "@/data/types";
import { useThemeColor } from "@/hooks/useThemeColor";
import {
  quietTimeOf,
  reminderText,
  requestNotificationPermission,
  scheduleDailyReminder,
  syncStreakAlert,
} from "@/lib/notifications";
import { useAuth } from "@/stores/auth";
import { usePreferences } from "@/stores/preferences";

// Figma 2.3 · Notification permission. Shown once, from Today, after signing up.
// "Allow notifications" brings up the iOS system prompt (Figma 2.4).
export default function NotificationPermissionScreen() {
  const name = useAuth((s) => s.user?.name ?? "");
  const quietTime = usePreferences((s) => s.quietTime);
  const ink = useThemeColor("text-primary");
  const green = useThemeColor("chip-green-text");

  const time = quietTimeOf(quietTime).display;
  const [picking, setPicking] = useState(false); // "Change" opens the three quiet times
  const [busy, setBusy] = useState(false);
  const [denied, setDenied] = useState(false);

  const pickTime = (id: QuietTimeId) => {
    const { tracks, setPlan } = usePreferences.getState();
    setPlan(tracks, id);
    setPicking(false);
  };

  const allow = async () => {
    setBusy(true);
    try {
      const granted = await requestNotificationPermission();
      if (granted) {
        await scheduleDailyReminder(quietTime, name);
        await syncStreakAlert();
        router.back();
      } else {
        setDenied(true); // stay here and explain how to turn it on later
      }
    } catch {
      setDenied(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScreenView
      footer={
        denied ? (
          <>
            <Button label="Open Settings" onPress={() => Linking.openSettings()} />
            <Text className="text-center">
              <TextLink tone="ink" size={14} onPress={() => router.back()}>
                Maybe later
              </TextLink>
            </Text>
          </>
        ) : (
          <>
            <Button label="Allow notifications" onPress={allow} loading={busy} />
            <Text className="text-center">
              <TextLink tone="ink" size={14} onPress={() => router.back()}>
                Not now
              </TextLink>
            </Text>
          </>
        )
      }
    >
      {/* Close sits on the left in this design, unlike the other modals. */}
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

      <View className="items-center">
        <Lamb pose="hello" height={170} decorative />
      </View>

      <Headline highlight="remind you" after=" tomorrow?">
        Want the lamb to
      </Headline>
      <Text className="font-sans text-body-m text-text-secondary">
        {denied
          ? "No problem. Notifications are off for Lamba right now. You can turn them on any time in your phone's Settings."
          : "One gentle nudge a day at your quiet time. No spam, no guilt."}
      </Text>

      {/* Reminder time, with "Change" to pick another quiet time. */}
      <View className="gap-sm rounded-[18px] bg-chip-green-bg px-md py-[12px]">
        <View className="flex-row items-center gap-[12px]">
          <BellIcon size={22} color={ink} />
          <View className="flex-1 gap-[2px]">
            <Text className="font-sans text-caption text-text-secondary">Daily reminder</Text>
            <Text className="font-sans-bold text-heading-s text-text-primary">{time}</Text>
          </View>
          <Pressable
            onPress={() => setPicking((p) => !p)}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Change reminder time"
            className="active:opacity-60"
          >
            <Text className="font-sans-semibold text-[13px] text-chip-green-text">
              {picking ? "Done" : "Change"}
            </Text>
          </Pressable>
        </View>
        {picking ? (
          <View className="flex-row gap-xs">
            {quietTimes.map((q) => {
              const selected = q.id === quietTime;
              return (
                <Pressable
                  key={q.id}
                  onPress={() => pickTime(q.id as QuietTimeId)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  className={`flex-1 items-center rounded-full border py-xs active:opacity-70 ${
                    selected ? "border-chip-green-text bg-bg-card" : "border-transparent bg-alpha-white-50"
                  }`}
                >
                  <Text
                    className="font-sans-semibold text-[13px]"
                    style={{ color: selected ? green : ink }}
                  >
                    {q.display}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </View>

      {/* What the notification will look like. */}
      <View
        className="flex-row items-center gap-[12px] rounded-[18px] bg-bg-card px-md py-[12px]"
        style={{ boxShadow: "0px 6px 16px 0px rgba(0, 0, 0, 0.1)" }}
        accessibilityLabel={`Preview: ${reminderText(quietTime, name)}`}
      >
        <View className="size-10 items-center justify-center overflow-hidden rounded-[12px] bg-brand-green-fill">
          <Lamb pose="happy" height={38} decorative />
        </View>
        <View className="flex-1 gap-[2px]">
          <View className="flex-row justify-between">
            <Text className="font-sans-semibold text-[13px] text-text-primary">Lamba</Text>
            <Text className="font-sans text-caption text-text-secondary">{time}</Text>
          </View>
          <Text className="font-sans text-caption text-text-primary">{reminderText(quietTime, name)}</Text>
        </View>
      </View>
    </ScreenView>
  );
}
