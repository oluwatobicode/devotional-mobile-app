import { FireIcon } from "@solar-icons/react-native/linear/fire";
import { HeartIcon } from "@solar-icons/react-native/linear/heart";
import { MedalRibbonIcon } from "@solar-icons/react-native/linear/medal-ribbon";
import { PlayIcon } from "@solar-icons/react-native/linear/play";
import { Pressable, Text, View } from "react-native";

import { useThemeColor } from "@/hooks/useThemeColor";
import { relativeDay } from "@/lib/dates";
import type { InboxItem, NotificationIcon } from "@/stores/inbox";

// Each app event gets an icon on a soft tinted circle (Figma 12.1 "Earlier" items).
// Full class names so Tailwind can find them; `ink` is a colour token for useThemeColor.
const ICONS = {
  badge: { Icon: MedalRibbonIcon, bg: "bg-chip-purple-bg", ink: "chip-purple-text" },
  answered: { Icon: HeartIcon, bg: "bg-chip-orange-bg", ink: "chip-orange-text" },
  sermon: { Icon: PlayIcon, bg: "bg-chip-blue-bg", ink: "chip-blue-text" },
  streak: { Icon: FireIcon, bg: "bg-chip-green-bg", ink: "chip-green-text" },
} as const;

/** "9m", "3h" for today; "Yesterday", "Mon" or "3 Dec" for older ones. */
export function timeAgo(minutesAgo: number, now = new Date()) {
  const date = new Date(now.getTime() - minutesAgo * 60_000);
  if (minutesAgo < 60) return `${Math.max(1, minutesAgo)}m`;
  if (relativeDay(date, now) === "Today") return `${Math.floor(minutesAgo / 60)}h`;
  return relativeDay(date, now);
}

type NotificationRowProps = {
  item: InboxItem;
  read: boolean;
  onPress: () => void;
  /** Only for invites: the Accept / Decline buttons. */
  onAccept?: () => void;
  onDecline?: () => void;
};

/** One notification. Unread: white card with a green dot. Read: outlined, no dot. */
export function NotificationRow({ item, read, onPress, onAccept, onDecline }: NotificationRowProps) {
  const time = timeAgo(item.minutesAgo);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${read ? "" : "New. "}${item.title}. ${item.body}. ${time}`}
      className={`flex-row items-start gap-3 rounded-md px-md py-3 active:opacity-80 ${
        read ? "border border-border-default" : "bg-bg-card"
      }`}
    >
      {item.avatar ? (
        <View className={`size-10 items-center justify-center rounded-full ${item.avatar.color}`}>
          <Text className="font-sans-bold text-[16px] text-text-on-dark">{item.avatar.letter}</Text>
        </View>
      ) : item.icon ? (
        <EventIcon icon={item.icon} />
      ) : null}

      <View className="flex-1 gap-[3px]">
        <View className="flex-row items-center gap-sm">
          <Text className="flex-1 font-sans-semibold text-label-m text-text-primary">{item.title}</Text>
          <Text className="font-sans text-caption text-text-secondary">{time}</Text>
        </View>
        <Text className="font-sans text-caption text-text-secondary">{item.body}</Text>

        {item.kind === "invite" && onAccept && onDecline ? (
          <View className="flex-row gap-2 pt-xs">
            <Pressable
              onPress={onAccept}
              accessibilityRole="button"
              className="rounded-full bg-brand-green-fill px-4 py-[7px] active:opacity-80"
            >
              <Text className="font-sans-semibold text-[13px] text-text-on-dark">Accept</Text>
            </Pressable>
            <Pressable
              onPress={onDecline}
              accessibilityRole="button"
              className="rounded-full border-[1.5px] border-border-default bg-bg-card px-4 py-[7px] active:opacity-80"
            >
              <Text className="font-sans-semibold text-[13px] text-text-primary">Decline</Text>
            </Pressable>
          </View>
        ) : null}
      </View>

      {read ? null : <View className="mt-1 size-2.5 rounded-full bg-brand-green-fill" />}
    </Pressable>
  );
}

function EventIcon({ icon }: { icon: NotificationIcon }) {
  const { Icon, bg, ink } = ICONS[icon];
  const color = useThemeColor(ink);
  return (
    <View className={`size-10 items-center justify-center rounded-full ${bg}`}>
      <Icon size={21} color={color} />
    </View>
  );
}
