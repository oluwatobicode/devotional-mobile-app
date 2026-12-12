import { SettingsIcon } from "@solar-icons/react-native/linear/settings";
import { ShareIcon } from "@solar-icons/react-native/linear/share";
import { router } from "expo-router";
import { Pressable, Share, View } from "react-native";

import { CenterHeader } from "@/components/CenterHeader";
import { useThemeColor } from "@/hooks/useThemeColor";
import { type Circle, inviteLink } from "@/lib/circles";

/** Opens the phone's share sheet with the circle's invite link. */
export function shareInvite(circle: Circle) {
  Share.share({
    message: `Join "${circle.name}" on Lamba. Use code ${circle.inviteCode} or tap ${inviteLink(circle.inviteCode)}`,
  });
}

/** Back arrow, grey title, and Share + Settings on the right (top of every circle screen). */
export function CircleTopBar({ circle, title }: { circle: Circle; title: string }) {
  const ink = useThemeColor("text-primary");

  return (
    <CenterHeader
      title={title}
      tone="soft"
      right={
        <View className="flex-row items-center gap-md">
          <Pressable
            onPress={() => shareInvite(circle)}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Share invite link"
            className="active:opacity-60"
          >
            <ShareIcon size={22} color={ink} />
          </Pressable>
          <Pressable
            onPress={() => router.push(`/circles/${circle.id}/settings`)}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Circle settings"
            className="active:opacity-60"
          >
            <SettingsIcon size={22} color={ink} />
          </Pressable>
        </View>
      }
    />
  );
}
