import { AltArrowRightIcon } from "@solar-icons/react-native/linear/alt-arrow-right";
import { BellIcon } from "@solar-icons/react-native/linear/bell";
import { CloseCircleIcon } from "@solar-icons/react-native/linear/close-circle";
import { HandHeartIcon } from "@solar-icons/react-native/linear/hand-heart";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { Chip } from "@/components/circles/Chip";
import { MemberAvatar } from "@/components/circles/MemberAvatar";
import { SheetView } from "@/components/circles/SheetView";
import { useThemeColor } from "@/hooks/useThemeColor";
import { canManage, isOwner } from "@/lib/circles";
import { useCircle, useCircles, useGaps, useNudgedToday } from "@/stores/circles";

// Figma 6.4 · Member actions sheet
export default function MemberActionsSheet() {
  const { id, memberId } = useLocalSearchParams<{ id: string; memberId: string }>();
  const circle = useCircle(id);
  const nudge = useCircles((s) => s.nudge);
  const standInGap = useCircles((s) => s.standInGap);
  const removeMember = useCircles((s) => s.removeMember);
  const nudged = useNudgedToday(id).includes(memberId);
  const { leftThisWeek, coveredToday } = useGaps(circle);

  const ink = useThemeColor("text-primary");
  const orange = useThemeColor("chip-orange-text");
  const rose = useThemeColor("accent-rose");
  const secondary = useThemeColor("text-secondary");

  const member = circle?.members.find((m) => m.id === memberId);
  if (!circle || !member) return null;

  const covered = coveredToday.includes(member.id);
  const needsHelp = member.role === "doer" && !member.doneToday && !covered;
  const canCover = needsHelp && leftThisWeek > 0;
  const canRemove = canManage(circle) && member.badge !== "owner";
  const status = [
    member.role === "doer" ? "Doer" : "Supporter",
    member.role === "doer" ? (member.doneToday ? "done today" : covered ? "covered by you" : "not yet today") : null,
    member.detail.toLowerCase().startsWith("usually") ? member.detail.replace("Usually prays at", "usually") : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const streakWord = circle.type === "family" ? "family streak" : "circle streak";

  return (
    <SheetView>
      <View className="flex-row items-center gap-3 pb-xs">
        <MemberAvatar name={member.name} color={member.color} size={44} />
        <View className="flex-1 gap-0.5">
          <Text accessibilityRole="header" className="font-sans-bold text-heading-s text-text-primary">
            {member.name}
          </Text>
          <Text className="font-sans text-caption text-text-secondary">{status}</Text>
        </View>
      </View>

      <ActionRow
        icon={<BellIcon size={20} color={ink} />}
        box="bg-bg-muted"
        title={nudged ? "Nudged today" : "Nudge"}
        description="Send a gentle reminder. Max 1 a day."
        right={<AltArrowRightIcon size={18} color={secondary} />}
        disabled={nudged || !needsHelp}
        onPress={() => {
          nudge(circle.id, member.id);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          router.back();
        }}
      />
      <ActionRow
        icon={<HandHeartIcon size={20} color={orange} />}
        box="bg-chip-orange-bg"
        title="Stand in the gap"
        description={`Pray for ${member.name} today so the ${streakWord} stays alive.`}
        right={<Chip label={`${leftThisWeek} left this week`} tone="orange" />}
        disabled={!canCover}
        onPress={() => {
          standInGap(circle.id, member.id);
          router.back();
          router.push("/prayer/session");
        }}
      />

      {canRemove ? (
        <>
          <View className="h-px bg-border-default" />
          <ActionRow
            icon={<CloseCircleIcon size={20} color={rose} />}
            box="bg-bg-muted"
            title="Remove from circle"
            titleClass="text-accent-rose"
            description={
              isOwner(circle)
                ? "Only you see this, because you own the circle."
                : "Only you see this, because you're an admin."
            }
            onPress={() => {
              removeMember(circle.id, member.id);
              router.back();
            }}
          />
        </>
      ) : null}

      <View className="pt-xs">
        <Button label="Cancel" variant="secondary" onPress={() => router.back()} />
      </View>
    </SheetView>
  );
}

type ActionRowProps = {
  icon: React.ReactNode;
  box: string;
  title: string;
  titleClass?: string;
  description: string;
  right?: React.ReactNode;
  disabled?: boolean;
  onPress: () => void;
};

function ActionRow({ icon, box, title, titleClass, description, right, disabled, onPress }: ActionRowProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      className={`flex-row items-center gap-3 py-sm ${disabled ? "opacity-50" : "active:opacity-70"}`}
    >
      <View className={`size-[38px] items-center justify-center rounded-sm ${box}`}>{icon}</View>
      <View className="flex-1 gap-0.5">
        <Text className={`font-sans-semibold text-[15px] ${titleClass ?? "text-text-primary"}`}>{title}</Text>
        <Text className="font-sans text-caption text-text-secondary">{description}</Text>
      </View>
      {right}
    </Pressable>
  );
}
