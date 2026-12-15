import * as Notifications from "expo-notifications";
import { type Href, router } from "expo-router";
import { useEffect } from "react";
import { AppState, Platform } from "react-native";

import { sync } from "@/api/sync";
import {
  setUpNotificationChannels,
  syncStreakAlert,
} from "@/lib/notifications";
import { mergeServerItems, type ServerInboxItem } from "@/stores/inbox";

const handled = new Set<string>();

// add a push's inbox item at once, then pull the rest
function keepInboxItem(notification: Notifications.Notification) {
  const item = notification.request.content.data?.inboxItem as ServerInboxItem | undefined;
  if (!item || typeof item.id !== "string") return;
  mergeServerItems([item]);
  void sync();
}

// open the screen a tapped notification points to
function openFromResponse(response: Notifications.NotificationResponse | null) {
  if (!response) return;

  if (response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER)
    return;

  const { request, date } = response.notification;
  const key = `${request.identifier}:${date}`;
  keepInboxItem(response.notification);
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
    const received = Notifications.addNotificationReceivedListener(keepInboxItem);

    const appState = AppState.addEventListener("change", (state) => {
      if (state === "active") void syncStreakAlert();
    });

    return () => {
      tapped.remove();
      received.remove();
      appState.remove();
    };
  }, [ready]);
}
