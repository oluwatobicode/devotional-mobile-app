import { CopyIcon } from "@solar-icons/react-native/linear/copy";
import { LinkIcon } from "@solar-icons/react-native/linear/link";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { CenterHeader } from "@/components/CenterHeader";
import { shareInvite } from "@/components/circles/CircleTopBar";
import { CircleMissing } from "@/components/circles/CircleMissing";
import { StepHeader } from "@/components/circles/StepHeader";
import { LambSays } from "@/components/LambSays";
import { ScreenView } from "@/components/Screen";
import { useThemeColor } from "@/hooks/useThemeColor";
import { inviteDaysLeft, inviteLink } from "@/lib/circles";
import { useCircle } from "@/stores/circles";

// Figma 7.3 · Create circle · invite. Also opened from "Invite more people" (6.10).
export default function InviteScreen() {
  // `step=new` when we come from the create flow, so the header shows "New circle · 3 of 3".
  const { id, step } = useLocalSearchParams<{ id: string; step?: string }>();
  const circle = useCircle(id);
  const [copied, setCopied] = useState<"code" | "link" | null>(null);
  const ink = useThemeColor("text-primary");
  const green = useThemeColor("brand-green");

  if (!circle) return <CircleMissing />;
  const fromCreate = step === "new";
  const days = inviteDaysLeft(circle);

  const copy = async (what: "code" | "link") => {
    await Clipboard.setStringAsync(what === "code" ? circle.inviteCode : `https://${inviteLink(circle.inviteCode)}`);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setCopied(what);
  };

  const done = () => {
    if (fromCreate) {
      // Close the whole create flow and open the new circle.
      router.dismissTo("/circles");
      router.push(`/circles/${circle.id}`);
    } else {
      router.back();
    }
  };

  return (
    <ScreenView
      footer={
        <>
          <Button label="Share invite link" onPress={() => shareInvite(circle)} />
          <Button label="Done" variant="secondary" onPress={done} />
        </>
      }
    >
      {fromCreate ? <StepHeader step={3} /> : <CenterHeader title={circle.name} tone="soft" />}

      {/* Figma uses "Lamb · Love"; the closest pose we have is "happy". */}
      <LambSays pose="happy">Two lambs are better than one. Bring your people!</LambSays>

      <Text accessibilityRole="header" className="font-display text-display-l text-text-primary">
        Invite your people
      </Text>
      <Text className="font-sans text-body-m text-text-secondary">
        Share the code or the link. Anyone with it can ask to join {circle.name}.
      </Text>

      <View className="gap-1 rounded-md border-[1.5px] border-dashed border-border-default bg-bg-card p-md">
        <Text className="font-sans text-caption text-text-secondary">Invite code</Text>
        <View className="flex-row items-center">
          <Text
            selectable
            className="flex-1 font-display text-[28px] leading-[34px] tracking-[2px] text-text-primary"
          >
            {circle.inviteCode}
          </Text>
          <Pressable
            onPress={() => copy("code")}
            accessibilityRole="button"
            accessibilityLabel="Copy invite code"
            className="size-[34px] items-center justify-center rounded-[10px] bg-bg-muted active:opacity-70"
          >
            <CopyIcon size={20} color={copied === "code" ? green : ink} />
          </Pressable>
        </View>
      </View>

      <View className="flex-row items-center gap-sm rounded-md bg-bg-card px-md py-3">
        <LinkIcon size={18} color={green} />
        <Text numberOfLines={1} className="flex-1 font-sans text-[13px] text-text-primary">
          {inviteLink(circle.inviteCode)}
        </Text>
        <Text
          onPress={() => copy("link")}
          accessibilityRole="button"
          suppressHighlighting
          className="font-sans-semibold text-[13px] text-brand-green"
        >
          {copied === "link" ? "Copied" : "Copy"}
        </Text>
      </View>

      <Text className="text-center font-sans text-caption text-text-secondary">
        Code expires in {days} {days === 1 ? "day" : "days"} · up to {circle.maxMembers} members
      </Text>
    </ScreenView>
  );
}
