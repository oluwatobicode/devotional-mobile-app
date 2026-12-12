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

// ── Ids ──────────────────────────────────────────────────────────────────────
// Fixed ids, so scheduling again replaces the old notification instead of adding a second.
const REMINDER_ID = "daily-reminder";
const STREAK_ID = "streak-alert";

/**
 * Android channels (Android 8+ shows nothing without one; users can mute each one in the
 * phone's settings). `circles` is not used by local notifications yet: it is for push
 * notifications from the server later (see docs/backend.md › Push notifications).
 */
export const CHANNELS = {
  reminders: { id: "reminders", name: "Daily reminder" },
  streak: { id: "streak", name: "Streak alerts" },
  circles: { id: "circles", name: "Circle activity" },
} as const;

/** The evening time of the "streak ends tonight" alert. */
const STREAK_HOUR = 20;

/** Notifications can't be scheduled in a web browser. */
const supported = Platform.OS === "ios" || Platform.OS === "android";

const GREETINGS: Record<QuietTimeId, string> = {
  morning: "Good morning",
  afternoon: "Good afternoon",
  evening: "Good evening",
};

/** The quiet time's clock time, e.g. "06:00" → { hour: 6, minute: 0 }, plus "6:00 AM". */
export function quietTimeOf(id: QuietTimeId) {
  const qt = quietTimes.find((q) => q.id === id) ?? quietTimes[0];
  const [hour, minute] = qt.time.split(":").map(Number);
  return { hour, minute, display: qt.display };
}

/** The text of the daily reminder. Also used for the preview card on the ask screen. */
export function reminderText(quietTime: QuietTimeId, name: string) {
  const first = name.split(" ")[0] || "friend";
  return `${GREETINGS[quietTime]}, ${first}! Today's reading and prayer are ready.`;
}

/**
 * Show reminders as a banner even when the app is open. Without this, a notification that
 * arrives while Lamba is on screen is silently dropped. Call once when the app starts.
 */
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

/**
 * Creates Lamba's Android channels (once per app start; calling it again is free).
 * Must run before scheduling, and before asking for permission: on Android 13+ the
 * system prompt only appears once the app has at least one channel.
 */
export function setUpNotificationChannels() {
  if (Platform.OS !== "android") return Promise.resolve();
  channelsReady ??= Promise.all(
    Object.values(CHANNELS).map((c) =>
      Notifications.setNotificationChannelAsync(c.id, { name: c.name, importance: AndroidImportance.DEFAULT }),
    ),
  )
    .then(() => undefined)
    .catch((error) => {
      channelsReady = null; // try again next time
      console.warn("Couldn't create notification channels", error);
    });
  return channelsReady;
}

/**
 * Ask the phone for permission to show notifications (the iOS system prompt, Figma 2.4).
 * Returns true if allowed. If the user said no before, iOS will not ask again and this
 * just returns false: they can turn it on later in the phone's Settings.
 */
export async function requestNotificationPermission() {
  if (!supported) return false;
  await setUpNotificationChannels();
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const answer = await Notifications.requestPermissionsAsync();
  return answer.granted;
}

/** True if Lamba may show notifications. Never asks. */
async function isAllowed() {
  if (!supported) return false;
  try {
    return (await Notifications.getPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

/** Cancels one scheduled notification. Never throws (e.g. in a browser or Expo Go quirk). */
async function cancel(id: string) {
  if (!supported) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
  } catch (error) {
    console.warn(`Couldn't cancel notification "${id}"`, error);
  }
}

// ── Daily reminder ────────────────────────────────────────────────────────────

/**
 * Schedule one local notification every day at the user's quiet time. Local notifications
 * are created on the phone itself (no server), so they also work in Expo Go.
 * Tapping it opens Today.
 */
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

/** Remove the daily reminder (e.g. if reminders are turned off in settings). */
export async function cancelDailyReminder() {
  await cancel(REMINDER_ID);
}

/**
 * Turn the daily reminder on or off from Settings. Turning it on asks for permission
 * first; returns false if the phone said no (so the switch can stay off).
 */
export async function setDailyReminder(on: boolean, quietTime: QuietTimeId, name: string) {
  if (!on) {
    await cancelDailyReminder();
    return true;
  }
  if (!(await requestNotificationPermission())) return false;
  await scheduleDailyReminder(quietTime, name);
  return true;
}

/** Move an existing reminder to a new quiet time. Does nothing if reminders are off or not allowed. */
export async function rescheduleDailyReminder(enabled: boolean, quietTime: QuietTimeId, name: string) {
  if (!enabled) return;
  if (await isAllowed()) await scheduleDailyReminder(quietTime, name);
}

// ── Streak alert ──────────────────────────────────────────────────────────────

/** `date` at 20:00. */
function eveningOf(date: Date) {
  const d = new Date(date);
  d.setHours(STREAK_HOUR, 0, 0, 0);
  return d;
}

/**
 * Keeps the one "Your streak ends tonight" alert (Settings › Streak alerts) up to date.
 * Call it after a task is done, when the switch changes, and when the app opens.
 *
 * - Today not finished and it's before 20:00 → alert today at 20:00.
 * - Otherwise (today done, or too late) → alert tomorrow at 20:00. If the user finishes
 *   tomorrow, this runs again and moves it to the day after.
 * - Only while there is a streak to lose, the switch is on and notifications are allowed.
 *
 * Reads the stores directly, so call it after they have loaded. Never throws.
 */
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
  // The streak that would end if that day is missed (counting back from the day before it).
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

/**
 * Settings › Streak alerts switch. Turning it on asks for permission first; returns false
 * if the phone said no (so the switch can stay off). Save the switch *before* calling this
 * with `on: true`, since syncStreakAlert reads it from the settings store.
 */
export async function setStreakAlerts(on: boolean) {
  if (on && !(await requestNotificationPermission())) return false;
  await syncStreakAlert();
  return true;
}

// ── Everything ────────────────────────────────────────────────────────────────

/** Removes every scheduled Lamba notification (sign out / account deleted). Never throws. */
export async function cancelAllNotifications() {
  if (!supported) return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch (error) {
    console.warn("Couldn't cancel notifications", error);
  }
}

// ── Push (later) ──────────────────────────────────────────────────────────────

/**
 * STUB, not used yet. Push notifications (sent by the server) need a development build
 * and an EAS projectId; they do not work in Expo Go on Android. See docs/backend.md ›
 * Push notifications (planned). When the backend is ready, this will:
 *   1. `await requestNotificationPermission()` (also creates the Android channels),
 *   2. `const { data } = await Notifications.getExpoPushTokenAsync({ projectId })`, with
 *      projectId from `Constants.expoConfig?.extra?.eas?.projectId` (expo-constants),
 *   3. send it to the server: `POST /me/push-token { token: data, platform: Platform.OS }`.
 * Returns the token, or null when it couldn't get one.
 */
export async function registerForPushNotifications(): Promise<string | null> {
  return null;
}
