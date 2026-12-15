import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import { Platform } from "react-native";

import quietTimes from "@/data/quiet-times.json";
import type { QuietTimeId } from "@/data/types";
import { addDays } from "@/lib/dates";
import { isDayComplete, streakLength } from "@/lib/progress";
import { usePreferences } from "@/stores/preferences";
import { useProgress } from "@/stores/progress";
import { useSettings } from "@/stores/settings";

const REMINDER_ID = "daily-reminder";
const STREAK_ID = "streak-alert";

export const CHANNELS = {
  reminders: { id: "reminders", name: "Daily reminder" },
  streak: { id: "streak", name: "Streak alerts" },
  circles: { id: "circles", name: "Circle activity" },
} as const;

const STREAK_HOUR = 20;

const supported = Platform.OS === "ios" || Platform.OS === "android";

const GREETINGS: Record<QuietTimeId, string> = {
  morning: "Good morning",
  afternoon: "Good afternoon",
  evening: "Good evening",
};

// hour, minute and label of a quiet time
export function quietTimeOf(id: QuietTimeId) {
  const qt = quietTimes.find((q) => q.id === id) ?? quietTimes[0];
  const [hour, minute] = qt.time.split(":").map(Number);
  return { hour, minute, display: qt.display };
}

// daily reminder text
export function reminderText(quietTime: QuietTimeId, name: string) {
  const first = name.split(" ")[0] || "friend";
  return `${GREETINGS[quietTime]}, ${first}! Today's reading and prayer are ready.`;
}

// show notifications while the app is open
export function showRemindersInForeground() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

let channelsReady: Promise<void> | null = null;

// create android notification channels once
export function setUpNotificationChannels() {
  if (Platform.OS !== "android") return Promise.resolve();
  channelsReady ??= Promise.all(
    Object.values(CHANNELS).map((c) =>
      Notifications.setNotificationChannelAsync(c.id, { name: c.name, importance: AndroidImportance.DEFAULT }),
    ),
  )
    .then(() => undefined)
    .catch((error) => {
      channelsReady = null;
      console.warn("Couldn't create notification channels", error);
    });
  return channelsReady;
}

// ask for notification permission
export async function requestNotificationPermission() {
  if (!supported) return false;
  await setUpNotificationChannels();
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const answer = await Notifications.requestPermissionsAsync();
  return answer.granted;
}

// true if notifications are allowed
async function isAllowed() {
  if (!supported) return false;
  try {
    return (await Notifications.getPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

// cancel one scheduled notification
async function cancel(id: string) {
  if (!supported) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
  } catch (error) {
    console.warn(`Couldn't cancel notification "${id}"`, error);
  }
}

// schedule the daily reminder at quiet time
export async function scheduleDailyReminder(quietTime: QuietTimeId, name: string) {
  if (!supported) return;
  try {
    await setUpNotificationChannels();
    await cancelDailyReminder();
    const { hour, minute } = quietTimeOf(quietTime);
    await Notifications.scheduleNotificationAsync({
      identifier: REMINDER_ID,
      content: { title: "Lamba", body: reminderText(quietTime, name), data: { url: "/" } },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour,
        minute,
        channelId: CHANNELS.reminders.id,
      },
    });
  } catch (error) {
    console.warn("Couldn't schedule the daily reminder", error);
  }
}

// remove the daily reminder
export async function cancelDailyReminder() {
  await cancel(REMINDER_ID);
}

// turn the daily reminder on or off
export async function setDailyReminder(on: boolean, quietTime: QuietTimeId, name: string) {
  if (!on) {
    await cancelDailyReminder();
    return true;
  }
  if (!(await requestNotificationPermission())) return false;
  await scheduleDailyReminder(quietTime, name);
  return true;
}

// move the reminder to a new quiet time
export async function rescheduleDailyReminder(enabled: boolean, quietTime: QuietTimeId, name: string) {
  if (!enabled) return;
  if (await isAllowed()) await scheduleDailyReminder(quietTime, name);
}

// the date at the streak alert hour
function eveningOf(date: Date) {
  const d = new Date(date);
  d.setHours(STREAK_HOUR, 0, 0, 0);
  return d;
}

// keep the "streak ends tonight" alert up to date
export async function syncStreakAlert() {
  if (!supported) return;
  await cancel(STREAK_ID);
  if (!useSettings.getState().notifications.streakAlerts) return;
  if (!(await isAllowed())) return;

  const now = new Date();
  const { done, graceUsed } = useProgress.getState();
  const plan = usePreferences.getState().tracks;
  const progress = { done, plan, graceUsed };

  const todayOpen = !isDayComplete(done, plan, now) && now < eveningOf(now);
  const when = todayOpen ? eveningOf(now) : eveningOf(addDays(now, 1));
  const days = streakLength(progress, todayOpen ? now : addDays(now, 1));
  if (days === 0) return;

  try {
    await setUpNotificationChannels();
    await Notifications.scheduleNotificationAsync({
      identifier: STREAK_ID,
      content: {
        title: "Your streak ends tonight",
        body: `Don't lose your ${days}-day streak. A few minutes with God keeps it going.`,
        data: { url: "/" },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: when,
        channelId: CHANNELS.streak.id,
      },
    });
  } catch (error) {
    console.warn("Couldn't schedule the streak alert", error);
  }
}

// turn streak alerts on or off
export async function setStreakAlerts(on: boolean) {
  if (on && !(await requestNotificationPermission())) return false;
  await syncStreakAlert();
  return true;
}

// cancel every scheduled notification
export async function cancelAllNotifications() {
  if (!supported) return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch (error) {
    console.warn("Couldn't cancel notifications", error);
  }
}

// push token registration, not used yet
export async function registerForPushNotifications(): Promise<string | null> {
  return null;
}
