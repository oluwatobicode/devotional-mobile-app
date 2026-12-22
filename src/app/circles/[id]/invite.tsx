import { CopyIcon } from "@solar-icons/react-native/linear/copy";
import { LinkIcon } from "@solar-icons/react-native/linear/link";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { CenterHeader } from "@/components/CenterHeader";
import { shareInvite } from "@/components/circles/CircleTopBar";
import { CircleMissing } from "@/components/circles/CircleMissing";
import { StepHeader } from "@/components/circles/StepHeader";
import { LambSays } from "@/components/LambSays";
import { ScreenView } from "@/components/Screen";
import { useNewInviteCode } from "@/hooks/circles/useCircles";
import { useThemeColor } from "@/hooks/useThemeColor";
import { apiMessage } from "@/lib/apiMessage";
import { canManage, inviteDaysLeft, inviteLink } from "@/lib/circles";
import { useCircle } from "@/stores/circles";

// invite page
export default function InviteScreen() {
  const { id, step } = useLocalSearchParams<{ id: string; step?: string }>();
  const circle = useCircle(id);
  const [copied, setCopied] = useState<"code" | "link" | null>(null);
  const newCode = useNewInviteCode(id);
  const ink = useThemeColor("text-primary");
  const green = useThemeColor("brand-green");

  if (!circle) return <CircleMissing />;
  const fromCreate = step === "new";
  const days = inviteDaysLeft(circle);
  const code = circle.inviteCode;
  const manager = canManage(circle);

  // copy code or link
  const copy = async (what: "code" | "link") => {
    if (!code) return;
    await Clipboard.setStringAsync(what === "code" ? code : `https://${inviteLink(code)}`);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setCopied(what);
  };

  // make a new code, stopping the old one
  const renew = () =>
    newCode.mutate(undefined, {
      onSuccess: () => setCopied(null),
      onError: (error) => Alert.alert("Couldn't make a new code", apiMessage(error)),
    });

  // finish inviting
  const done = () => {
    if (fromCreate) {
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
          {code ? (
            <Button label="Share invite link" onPress={() => shareInvite(circle)} />
          ) : manager ? (
            <Button label="New code" loading={newCode.isPending} onPress={renew} />
          ) : null}
          <Button label="Done" variant="secondary" onPress={done} />
        </>
      }
    >
      {fromCreate ? <StepHeader step={3} /> : <CenterHeader title={circle.name} tone="soft" />}

      <LambSays pose="happy">Two lambs are better than one. Bring your people!</LambSays>

      <Text accessibilityRole="header" className="font-display text-display-l text-text-primary">
        Invite your people
      </Text>
      <Text className="font-sans text-body-m text-text-secondary">
        Share the code or the link. Anyone with it can ask to join {circle.name}.
      </Text>

      {code ? (
        <>
          <View className="gap-1 rounded-md border-[1.5px] border-dashed border-border-default bg-bg-card p-md">
            <Text className="font-sans text-caption text-text-secondary">Invite code</Text>
            <View className="flex-row items-center">
              <Text
                selectable
                numberOfLines={1}
                adjustsFontSizeToFit
                className="flex-1 font-display text-[28px] leading-[34px] tracking-[2px] text-text-primary"
              >
                {code}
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
              {inviteLink(code)}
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
          {manager ? (
            <Text
              onPress={newCode.isPending ? undefined : renew}
              accessibilityRole="button"
              suppressHighlighting
              className="text-center font-sans-semibold text-[13px] text-brand-green"
            >
              {newCode.isPending ? "Making a new code…" : "Make a new code"}
            </Text>
          ) : null}
        </>
      ) : (
        <View className="gap-1 rounded-md bg-bg-card p-md">
          <Text className="font-sans-semibold text-label-m text-text-primary">This code has expired</Text>
          <Text className="font-sans text-caption text-text-secondary">
            {manager ? "Make a new one to invite people." : "Ask the owner or an admin for a new code."}
          </Text>
        </View>
      )}
    </ScreenView>
  );
}
