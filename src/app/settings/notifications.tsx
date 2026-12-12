import { BellIcon } from "@solar-icons/react-native/linear/bell";
import { FireIcon } from "@solar-icons/react-native/linear/fire";
import { UsersGroupRoundedIcon } from "@solar-icons/react-native/linear/users-group-rounded";
import { Alert, Text, View } from "react-native";

import { CenterHeader } from "@/components/CenterHeader";
import { ScreenView } from "@/components/Screen";
import { SettingRow } from "@/components/SettingRow";
import quietTimes from "@/data/quiet-times.json";
import { setDailyReminder, setStreakAlerts } from "@/lib/notifications";
import { useAuth } from "@/stores/auth";
import { usePreferences } from "@/stores/preferences";
import { useSettings } from "@/stores/settings";

// Settings › Notifications. The daily reminder and streak alert are real local notifications;
// circle activity is a saved choice for push notifications from the server later.
export default function NotificationsSettingsScreen() {
  const notifications = useSettings((s) => s.notifications);
  const setNotification = useSettings((s) => s.setNotification);
  const quietTime = usePreferences((s) => s.quietTime);
  const name = useAuth((s) => s.user?.name.split(" ")[0] ?? "friend");
  const time = quietTimes.find((q) => q.id === quietTime)?.display ?? "";

  const onDailyReminder = async (on: boolean) => {
    const ok = await setDailyReminder(on, quietTime, name);
    if (ok) return setNotification("dailyReminder", on);
    Alert.alert(
      "Notifications are off",
      "Turn on notifications for Lamba in your phone's Settings to get a daily reminder.",
    );
  };

  const onStreakAlerts = async (on: boolean) => {
    // Save first: the alert is scheduled from the saved switch.
    setNotification("streakAlerts", on);
    if (await setStreakAlerts(on)) return;
    setNotification("streakAlerts", false);
    Alert.alert(
      "Notifications are off",
      "Turn on notifications for Lamba in your phone's Settings to get streak alerts.",
    );
  };

  return (
    <ScreenView>
      <CenterHeader title="Notifications" tone="soft" />
      <View className="gap-lg rounded-[20px] bg-bg-card px-[14px] py-[14px]">
        <SettingRow
          icon={BellIcon}
          title="Daily reminder"
          description={`A gentle nudge at ${time}`}
          value={notifications.dailyReminder}
          onValueChange={onDailyReminder}
        />
        <SettingRow
          icon={FireIcon}
          title="Streak alerts"
          description="In the evening, if today isn't done yet"
          value={notifications.streakAlerts}
          onValueChange={onStreakAlerts}
        />
        <SettingRow
          icon={UsersGroupRoundedIcon}
          title="Circle activity"
          description="New prayer requests and replies"
          value={notifications.circleActivity}
          onValueChange={(on) => setNotification("circleActivity", on)}
        />
      </View>
      <Text className="font-sans text-caption text-text-secondary">
        You can also turn notifications off for Lamba in your phone&apos;s settings.
      </Text>
    </ScreenView>
  );
}
