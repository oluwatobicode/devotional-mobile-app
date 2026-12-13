import { AltArrowLeftIcon } from "@solar-icons/react-native/linear/alt-arrow-left";
import * as Notifications from "expo-notifications";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { AppState, Linking, Pressable, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { AllCaughtUp, NotificationsOff } from "@/components/notifications/InboxStates";
import { NotificationRow } from "@/components/notifications/NotificationRow";
import { ScreenView } from "@/components/Screen";
import { TextLink } from "@/components/TextLink";
import { useThemeColor } from "@/hooks/useThemeColor";
import { relativeDay } from "@/lib/dates";
import { type InboxItem, isRead, useInbox, useInboxItems, useUnreadCount } from "@/stores/inbox";

/** "checking" until the phone answers; then whether Lamba may show notifications. */
type Permission = "checking" | "on" | "off";

/**
 * Asks the phone whether notifications are allowed. Checks again whenever the app comes back
 * to the front, so after turning them on in Settings the inbox appears straight away.
 */
function useNotificationPermission() {
  const [permission, setPermission] = useState<Permission>("checking");
  const [canAskAgain, setCanAskAgain] = useState(false);

  useEffect(() => {
    const check = () =>
      Notifications.getPermissionsAsync().then((p) => {
        // These run later, when the answer arrives (not during the effect itself).
        setPermission(p.granted ? "on" : "off");
        setCanAskAgain(p.canAskAgain);
      });
    check();
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") check();
    });
    return () => sub.remove();
  }, []);

  /** Shows the system prompt if the phone still allows it, otherwise opens Lamba's settings. */
  const turnOn = async () => {
    if (canAskAgain) {
      const answer = await Notifications.requestPermissionsAsync();
      if (answer.granted) return setPermission("on");
      setCanAskAgain(answer.canAskAgain);
      if (answer.canAskAgain) return;
    }
    Linking.openSettings();
  };

  return { permission, turnOn };
}

/** True if the item arrived today (its "minutes ago" lands on today's date). */
const isToday = (item: InboxItem, now: Date) =>
  relativeDay(new Date(now.getTime() - item.minutesAgo * 60_000), now) === "Today";

// Figma 12.1 · Notifications inbox, 12.2 · All caught up, 12.3 · Notifications turned off
export default function NotificationsScreen() {
  const ink = useThemeColor("text-primary");
  const { permission, turnOn } = useNotificationPermission();
  // "Not now" on 12.3 lets you see the inbox anyway.
  const [skipOff, setSkipOff] = useState(false);

  const items = useInboxItems();
  const unread = useUnreadCount();
  const readIds = useInbox((s) => s.readIds);
  const markRead = useInbox((s) => s.markRead);
  const markAllRead = useInbox((s) => s.markAllRead);
  const dismiss = useInbox((s) => s.dismiss);
  const clearAll = useInbox((s) => s.clearAll);

  const back = () => router.canGoBack() && router.back();

  // Wait for the phone's answer, so the "off" screen doesn't flash.
  if (permission === "checking") return <ScreenView>{null}</ScreenView>;

  if (permission === "off" && !skipOff) {
    return (
      <ScreenView
        footer={
          <>
            <Button label="Open settings" onPress={turnOn} />
            <View className="items-center">
              <TextLink size={14} onPress={() => setSkipOff(true)}>
                Not now
              </TextLink>
            </View>
          </>
        }
      >
        <BackButton color={ink} onPress={back} />
        <NotificationsOff />
      </ScreenView>
    );
  }

  const now = new Date();
  const today = items.filter((n) => isToday(n, now));
  const earlier = items.filter((n) => !isToday(n, now));

  const open = (item: InboxItem) => {
    markRead(item.id);
    router.push(item.href);
  };

  const renderRow = (item: InboxItem) => (
    <NotificationRow
      key={item.id}
      item={item}
      read={isRead(item, readIds)}
      onPress={() => open(item)}
      onAccept={() => open(item)}
      onDecline={() => dismiss(item.id)}
    />
  );

  return (
    <ScreenView>
      <View className="-my-2 h-11 flex-row items-center justify-between">
        <BackButton color={ink} onPress={back} />
        {/* With unread items: mark them all read. Once everything is read: clear the list. */}
        {items.length === 0 ? null : unread > 0 ? (
          <TextLink onPress={markAllRead}>Mark all read</TextLink>
        ) : (
          <TextLink onPress={clearAll}>Clear all</TextLink>
        )}
      </View>

      <Text accessibilityRole="header" className="font-display text-display-l text-text-primary">
        Notifications
      </Text>

      {items.length === 0 ? (
        <AllCaughtUp />
      ) : (
        <>
          {today.length > 0 ? <SectionLabel title="Today" /> : null}
          {today.map(renderRow)}
          {earlier.length > 0 ? <SectionLabel title="Earlier" /> : null}
          {earlier.map(renderRow)}
        </>
      )}
    </ScreenView>
  );
}

function BackButton({ color, onPress }: { color: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={12}
      accessibilityRole="button"
      accessibilityLabel="Go back"
      className="self-start active:opacity-60"
    >
      <AltArrowLeftIcon size={24} color={color} />
    </Pressable>
  );
}

function SectionLabel({ title }: { title: string }) {
  return (
    <Text className="pt-xs font-sans-semibold text-overline uppercase text-text-secondary">{title}</Text>
  );
}
