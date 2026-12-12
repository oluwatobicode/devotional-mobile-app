import { CalendarIcon } from "@solar-icons/react-native/linear/calendar";
import { FireIcon } from "@solar-icons/react-native/linear/fire";
import { HeartIcon } from "@solar-icons/react-native/linear/heart";
import { LockIcon } from "@solar-icons/react-native/linear/lock";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";

import { Button } from "@/components/Button";
import { MemberAvatar } from "@/components/circles/MemberAvatar";
import { Notice } from "@/components/circles/Notice";
import { OptionCard } from "@/components/circles/OptionCard";
import { Lamb } from "@/components/Lamb";
import { ModalHeader } from "@/components/ModalHeader";
import { ScreenView } from "@/components/Screen";
import { TextLink } from "@/components/TextLink";
import { useThemeColor } from "@/hooks/useThemeColor";
import { challengeDay, findCircleByCode, owner, type Role } from "@/lib/circles";
import { useCircles } from "@/stores/circles";

// Figma 7.5 · Accept invite · choose role
export default function AcceptInviteScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const joinCircle = useCircles((s) => s.joinCircle);
  const [role, setRole] = useState<Role>("doer");
  const ink = useThemeColor("text-on-accent");
  const green = useThemeColor("chip-green-text");
  const purple = useThemeColor("chip-purple-text");

  const circle = code ? findCircleByCode(code) : undefined;
  if (!circle) {
    // Bad link: send them to the code screen, which shows the 11.12 error.
    return (
      <ScreenView footer={<Button label="Enter a code" onPress={() => router.replace("/circles/join")} />}>
        <ModalHeader title="Invitation" />
        <Text className="pt-xl text-center font-sans text-body-m text-text-secondary">
          This invitation could not be found.
        </Text>
      </ScreenView>
    );
  }

  const inviter = owner(circle);
  const isChurch = circle.type === "church";
  const ch = circle.challenge;
  const details = ch
    ? [ch.rule, `Day ${challengeDay(ch)} of ${ch.totalDays}`, isChurch ? null : `${circle.members.length} members`]
        .filter(Boolean)
        .join(" · ")
    : `${circle.members.length} members`;

  const accept = () => {
    const id = joinCircle(circle.inviteCode, role);
    if (!id) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    // Close the join screens and open the circle.
    router.dismissTo("/circles");
    router.push(`/circles/${id}`);
  };

  return (
    <ScreenView
      footer={
        <>
          <Button label={`Join as ${role === "doer" ? "Doer" : "Supporter"}`} onPress={accept} />
          <View className="items-center">
            <TextLink tone="ink" size={14} onPress={() => router.dismissTo("/circles")}>
              Not now
            </TextLink>
          </View>
        </>
      }
    >
      <ModalHeader title="Invitation" onClose={() => router.dismissTo("/circles")} />

      <View className="flex-row items-end justify-center">
        <Lamb pose="happy" height={110} decorative />
        {inviter ? (
          <View className="-ml-6 mb-2">
            <MemberAvatar name={inviter.name} color={inviter.color} size={64} />
          </View>
        ) : null}
      </View>
      <Text accessibilityRole="header" className="text-center font-display text-[24px] leading-[29px] text-text-primary">
        {inviter ? `${inviter.name} invited you to ${circle.name}` : `Join ${circle.name}`}
      </Text>

      {ch ? (
        <View className="flex-row items-center gap-sm rounded-md bg-track-prayer p-md">
          <CalendarIcon size={22} color={ink} />
          <View className="flex-1 gap-0.5">
            <Text className="font-sans-bold text-[15px] text-text-on-accent">{ch.label}</Text>
            <Text className="font-sans text-caption text-text-on-accent">{details}</Text>
          </View>
        </View>
      ) : null}

      <Text className="mt-xs font-sans-bold text-heading-s text-text-primary">How do you want to join?</Text>
      <OptionCard
        title="Doer"
        description={`Do the challenge daily and keep the ${circle.type === "family" ? "family" : "circle"} streak`}
        selected={role === "doer"}
        onPress={() => setRole("doer")}
        icon={<FireIcon size={20} color={green} />}
        iconBox="bg-chip-green-bg"
      />
      <OptionCard
        title="Supporter"
        description="Skip the challenge. Cheer, nudge and pray for others."
        selected={role === "supporter"}
        onPress={() => setRole("supporter")}
        icon={<HeartIcon size={20} color={purple} />}
        iconBox="bg-chip-purple-bg"
      />
      <Notice tone="muted" icon={LockIcon}>
        Members see your ticks and the requests you share. Your journal stays private.
      </Notice>
    </ScreenView>
  );
}
