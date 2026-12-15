import * as Notifications from "expo-notifications";
import { type Href, router } from "expo-router";
import { useEffect } from "react";
import { AppState, Platform } from "react-native";

import {
  setUpNotificationChannels,
  syncStreakAlert,
} from "@/lib/notifications";

const handled = new Set<string>();

// open the screen a tapped notification points to
function openFromResponse(response: Notifications.NotificationResponse | null) {
  if (!response) return;

  if (response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER)
    return;

  const { request, date } = response.notification;
  const key = `${request.identifier}:${date}`;
  if (handled.has(key)) return;
  handled.add(key);

  const url = request.content.data?.url;
  if (typeof url === "string" && url.startsWith("/")) router.push(url as Href);
  Notifications.clearLastNotificationResponse();
}

// set up notifications and handle taps
export function useNotifications(ready: boolean) {
  useEffect(() => {
    if (!ready || Platform.OS === "web") return;

    void setUpNotificationChannels();
    void syncStreakAlert();

    try {
      openFromResponse(Notifications.getLastNotificationResponse());
    } catch (error) {
      console.warn("Couldn't read the last notification", error);
    }

    const tapped =
      Notifications.addNotificationResponseReceivedListener(openFromResponse);

    const appState = AppState.addEventListener("change", (state) => {
      if (state === "active") void syncStreakAlert();
    });

    return () => {
      tapped.remove();
      appState.remove();
    };
  }, [ready]);
}
