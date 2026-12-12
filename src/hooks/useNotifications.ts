import * as Notifications from "expo-notifications";
import { type Href, router } from "expo-router";
import { useEffect } from "react";
import { AppState, Platform } from "react-native";

import { setUpNotificationChannels, syncStreakAlert } from "@/lib/notifications";

/** Tapped notifications already handled, so the same tap never opens a screen twice. */
const handled = new Set<string>();

/**
 * Opens the screen a notification points to. Every Lamba notification carries
 * `data: { url: "/some/screen" }` (local ones now, push ones from the server later).
 */
function openFromResponse(response: Notifications.NotificationResponse | null) {
  if (!response) return;
  // Only a plain tap on the notification (not a button on it, or swiping it away).
  if (response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;

  const { request, date } = response.notification;
  const key = `${request.identifier}:${date}`;
  if (handled.has(key)) return;
  handled.add(key);

  const url = request.content.data?.url;
  // Only paths inside the app ("/circles/c1"), never a web address.
  if (typeof url === "string" && url.startsWith("/")) router.push(url as Href);
  // Forget it, so it isn't picked up again the next time the app starts.
  Notifications.clearLastNotificationResponse();
}

/**
 * Notifications for the whole app. Call once in the root layout.
 *
 * Pass `ready` = true once the stores have loaded, the screens are on screen and someone is
 * signed in. Until then nothing happens (pushing a screen before the navigator exists, or
 * to a signed-in screen while signed out, would fail).
 *
 * When ready it:
 * - opens the right screen when a notification is tapped: the tap that launched the app
 *   (cold start) and taps while the app is running or in the background,
 * - creates the Android channels,
 * - keeps the "streak ends tonight" alert correct each time the app comes to the front
 *   (a new day may have started, or permission may have changed in the phone's Settings).
 */
export function useNotifications(ready: boolean) {
  useEffect(() => {
    if (!ready || Platform.OS === "web") return;

    void setUpNotificationChannels();
    void syncStreakAlert();

    // The tap that opened the app, if any (docs: Expo Router + notifications, SDK 58).
    try {
      openFromResponse(Notifications.getLastNotificationResponse());
    } catch (error) {
      console.warn("Couldn't read the last notification", error);
    }

    // Taps while the app is open or in the background.
    const tapped = Notifications.addNotificationResponseReceivedListener(openFromResponse);

    const appState = AppState.addEventListener("change", (state) => {
      if (state === "active") void syncStreakAlert();
    });

    return () => {
      tapped.remove();
      appState.remove();
    };
  }, [ready]);
}
