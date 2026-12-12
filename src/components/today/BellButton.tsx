import { BellIcon } from "@solar-icons/react-native/linear/bell";
import { router } from "expo-router";
import { Pressable, View } from "react-native";

import { useThemeColor } from "@/hooks/useThemeColor";
import { useUnreadCount } from "@/stores/inbox";

type BellButtonProps = {
  /**
   * Pass `false` to never show the dot. By default the dot shows only when the
   * notifications inbox has unread items (the count comes from the inbox store).
   */
  unread?: boolean;
};

export function BellButton({ unread = true }: BellButtonProps) {
  const ink = useThemeColor("text-primary");
  const unreadCount = useUnreadCount();
  const showDot = unread && unreadCount > 0;

  return (
    <Pressable
      onPress={() => router.push("/notifications")}
      accessibilityRole="button"
      accessibilityLabel={showDot ? `Notifications, ${unreadCount} new` : "Notifications"}
      className="size-10 items-center justify-center rounded-full bg-bg-card active:opacity-80"
    >
      <BellIcon size={22} color={ink} />
      {showDot ? (
        <View className="absolute left-[25px] top-[7px] size-2.5 rounded-full border-2 border-bg-card bg-brand-green-fill" />
      ) : null}
    </Pressable>
  );
}
