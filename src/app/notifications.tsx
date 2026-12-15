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
import { useInboxFeed, useOlderInbox } from "@/hooks/inbox/useInboxFeed";
import { useThemeColor } from "@/hooks/useThemeColor";
import { relativeDay } from "@/lib/dates";
import { type InboxItem, isRead, useInbox, useInboxItems, useUnreadCount } from "@/stores/inbox";

type Permission = "checking" | "on" | "off";

// notification permission state
function useNotificationPermission() {
  const [permission, setPermission] = useState<Permission>("checking");
  const [canAskAgain, setCanAskAgain] = useState(false);

  useEffect(() => {
    // read the permission
    const check = () =>
      Notifications.getPermissionsAsync().then((p) => {
        setPermission(p.granted ? "on" : "off");
        setCanAskAgain(p.canAskAgain);
      });
    check();
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") check();
    });
    return () => sub.remove();
  }, []);

  // ask for permission or open settings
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

// check if an item arrived today
const isToday = (item: InboxItem, now: Date) =>
  relativeDay(new Date(now.getTime() - item.minutesAgo * 60_000), now) === "Today";

// notifications page
export default function NotificationsScreen() {
  const ink = useThemeColor("text-primary");
  const { permission, turnOn } = useNotificationPermission();
  const [skipOff, setSkipOff] = useState(false);

  const feed = useInboxFeed();
  const older = useOlderInbox();
  const items = useInboxItems();
  const unread = useUnreadCount();
  const readIds = useInbox((s) => s.readIds);
  const markRead = useInbox((s) => s.markRead);
  const markAllRead = useInbox((s) => s.markAllRead);
  const dismiss = useInbox((s) => s.dismiss);
  const clearAll = useInbox((s) => s.clearAll);

  // go back
  const back = () => router.canGoBack() && router.back();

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

  // open a notification
  const open = (item: InboxItem) => {
    markRead(item.id);
    router.push(item.href);
  };

  // render one row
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

      {feed.hasOlder ? (
        <View className="items-center">
          <TextLink onPress={() => !older.isPending && older.mutate()}>
            {older.isPending ? "Loading…" : "Show older"}
          </TextLink>
        </View>
      ) : null}
    </ScreenView>
  );
}

// back button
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

// section label
function SectionLabel({ title }: { title: string }) {
  return (
    <Text className="pt-xs font-sans-semibold text-overline uppercase text-text-secondary">{title}</Text>
  );
}
