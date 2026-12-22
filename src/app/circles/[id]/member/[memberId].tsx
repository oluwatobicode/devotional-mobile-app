import { AltArrowRightIcon } from "@solar-icons/react-native/linear/alt-arrow-right";
import { BellIcon } from "@solar-icons/react-native/linear/bell";
import { CloseCircleIcon } from "@solar-icons/react-native/linear/close-circle";
import { FlagIcon } from "@solar-icons/react-native/linear/flag";
import { HandHeartIcon } from "@solar-icons/react-native/linear/hand-heart";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import { Alert, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { ActionRow } from "@/components/circles/ActionRow";
import { Chip } from "@/components/circles/Chip";
import { MemberAvatar } from "@/components/circles/MemberAvatar";
import { SheetView } from "@/components/circles/SheetView";
import { useNudge, useRemoveMember } from "@/hooks/circles/useCircles";
import { useThemeColor } from "@/hooks/useThemeColor";
import { apiMessage } from "@/lib/apiMessage";
import { canManage, isOwner, ME } from "@/lib/circles";
import { dayKey } from "@/lib/dates";
import { useCircle, useCircles, useGaps, useNudgedToday } from "@/stores/circles";
import { newId } from "@/stores/prayer";

// member actions page
export default function MemberActionsSheet() {
  const { id, memberId } = useLocalSearchParams<{ id: string; memberId: string }>();
  const circle = useCircle(id);
  const nudge = useNudge(id);
  const setPendingCover = useCircles((s) => s.setPendingCover);
  const removeMember = useRemoveMember(id);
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
  const canRemove =
    canManage(circle) && member.badge !== "owner" && (isOwner(circle) || member.badge !== "admin");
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
        disabled={nudged || !needsHelp || nudge.isPending}
        onPress={() =>
          nudge.mutate(member.id, {
            onSuccess: () => {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              router.back();
            },
            onError: (error) => Alert.alert("Couldn't nudge", apiMessage(error)),
          })
        }
      />
      <ActionRow
        icon={<HandHeartIcon size={20} color={orange} />}
        box="bg-chip-orange-bg"
        title="Stand in the gap"
        description={`Pray for ${member.name} today so the ${streakWord} stays alive.`}
        right={<Chip label={`${leftThisWeek} left this week`} tone="orange" />}
        disabled={!canCover}
        onPress={() => {
          setPendingCover({ circleId: circle.id, memberId: member.id, day: dayKey(new Date()), key: newId() });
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
            onPress={() =>
              removeMember.mutate(member.id, {
                onSuccess: () => {
                  router.back();
                  Alert.alert("Removed", "We made a new invite code so they can't rejoin with the old one.");
                },
                onError: (error) => Alert.alert("Couldn't remove them", apiMessage(error)),
              })
            }
          />
        </>
      ) : null}

      {member.id === ME ? null : (
        <ActionRow
          icon={<FlagIcon size={20} color={secondary} />}
          box="bg-bg-muted"
          title="Report"
          description="Tell the Lamba team something isn't right."
          onPress={() => {
            router.back();
            router.push(`/circles/${circle.id}/report?type=user&target=${member.id}`);
          }}
        />
      )}

      <View className="pt-xs">
        <Button label="Cancel" variant="secondary" onPress={() => router.back()} />
      </View>
    </SheetView>
  );
}
