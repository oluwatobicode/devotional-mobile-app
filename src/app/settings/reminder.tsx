import { Text, View } from "react-native";

import { CenterHeader } from "@/components/CenterHeader";
import { ScreenView } from "@/components/Screen";
import { TimeOption } from "@/components/TimeOption";
import quietTimes from "@/data/quiet-times.json";
import type { QuietTimeId } from "@/data/types";
import { rescheduleDailyReminder } from "@/lib/notifications";
import { useAuth } from "@/stores/auth";
import { usePreferences } from "@/stores/preferences";
import { useSettings } from "@/stores/settings";

// Settings › Reminder time. Same choices as onboarding (Figma 1.5); saves straight away.
export default function ReminderScreen() {
  const tracks = usePreferences((s) => s.tracks);
  const quietTime = usePreferences((s) => s.quietTime);
  const setPlan = usePreferences((s) => s.setPlan);

  return (
    <ScreenView>
      <CenterHeader title="Reminder time" tone="soft" />
      <Text className="font-sans text-body-m text-text-secondary">
        When should Lamb nudge you for your quiet time?
      </Text>
      <View className="gap-[10px]" accessibilityRole="radiogroup">
        {quietTimes.map((option) => (
          <TimeOption
            key={option.id}
            option={option}
            selected={quietTime === option.id}
            onPress={() => {
              const id = option.id as QuietTimeId;
              setPlan(tracks, id);
              // If the daily reminder is on, move it to the new time.
              const name = useAuth.getState().user?.name.split(" ")[0] ?? "friend";
              void rescheduleDailyReminder(useSettings.getState().notifications.dailyReminder, id, name);
            }}
          />
        ))}
      </View>
    </ScreenView>
  );
}
