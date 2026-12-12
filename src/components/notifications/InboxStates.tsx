import { Text, View } from "react-native";

import { Lamb } from "@/components/Lamb";

// Figma 12.2 · All caught up (nothing left in the inbox)
export function AllCaughtUp() {
  return (
    <View className="items-center gap-sm px-sm pt-[60px]">
      <Lamb pose="sleepy" height={190} decorative />
      <Text className="text-center font-display-bold text-heading-m text-text-primary">All caught up</Text>
      <Text className="text-center font-sans text-body-m text-text-secondary">
        Nudges, circle invites and answered prayers will show up here. Lamb is taking a nap until then.
      </Text>
    </View>
  );
}

const STEPS = ["Open Settings, then Notifications", "Find Lamba in the list", "Turn on Allow Notifications"];

// Figma 12.3 · Notifications turned off (the body; the buttons live in the screen's footer)
export function NotificationsOff() {
  return (
    <View className="gap-md">
      <View className="items-center">
        <Lamb pose="waiting" height={150} decorative />
      </View>
      <Text accessibilityRole="header" className="text-center font-display text-display-l text-text-primary">
        Notifications are off
      </Text>
      <Text className="text-center font-sans text-body-m text-text-secondary">
        Lamb can&apos;t remind you about your quiet time, circle nudges or answered prayers. Turn them on in your
        phone settings.
      </Text>

      <View className="gap-sm rounded-md bg-bg-card px-4 py-md">
        <Text className="font-sans-semibold text-overline uppercase text-text-secondary">On iPhone</Text>
        {STEPS.map((step, i) => (
          <View key={step} className="flex-row items-center gap-sm">
            <View className="size-6 items-center justify-center rounded-sm bg-brand-ink">
              <Text className="font-sans-bold text-caption text-text-on-dark">{i + 1}</Text>
            </View>
            <Text className="flex-1 font-sans text-body-m text-text-primary">{step}</Text>
          </View>
        ))}
        <Text className="font-sans text-caption text-text-secondary">
          On Android: Settings, Apps, Lamba, Notifications, then turn them on.
        </Text>
      </View>
    </View>
  );
}
