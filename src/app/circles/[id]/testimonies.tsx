import { CheckCircleIcon } from "@solar-icons/react-native/bold/check-circle";
import { AddCircleIcon } from "@solar-icons/react-native/linear/add-circle";
import { HandHeartIcon } from "@solar-icons/react-native/linear/hand-heart";
import { router, useLocalSearchParams } from "expo-router";
import { Alert, Pressable, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { CenterHeader } from "@/components/CenterHeader";
import { Chip } from "@/components/circles/Chip";
import { CircleMissing } from "@/components/circles/CircleMissing";
import { MemberAvatar } from "@/components/circles/MemberAvatar";
import { MoreButton } from "@/components/circles/MoreButton";
import { useMe } from "@/components/circles/useMe";
import { Lamb } from "@/components/Lamb";
import { ScreenView } from "@/components/Screen";
import { useCircleDetail } from "@/hooks/circles/useCircles";
import { useOlderTestimonies, useRemoveTestimony, useToggleAmen } from "@/hooks/circles/useCircleWall";
import { useThemeColor } from "@/hooks/useThemeColor";
import { apiMessage } from "@/lib/apiMessage";
import { canManage, ME, type Testimony } from "@/lib/circles";
import { relativeDay } from "@/lib/dates";

// testimonies page
export default function TestimoniesScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { circle } = useCircleDetail(id);
  const toggleAmen = useToggleAmen(id);
  const removeTestimony = useRemoveTestimony(id);
  const older = useOlderTestimonies(id);
  const me = useMe();
  const green = useThemeColor("chip-green-text");
  const ink = useThemeColor("text-primary");
  const orange = useThemeColor("chip-orange-text");

  if (!circle) return <CircleMissing />;
  const manager = canManage(circle);
  const failed = (error: unknown) => Alert.alert("Couldn't save that", apiMessage(error));

  // menu for someone else's testimony
  const openMenu = (t: Testimony) =>
    Alert.alert("Testimony", undefined, [
      { text: "Report", onPress: () => router.push(`/circles/${circle.id}/report?type=testimony&target=${t.id}`) },
      ...(manager ? [{ text: "Remove", style: "destructive" as const, onPress: () => confirmRemove(t) }] : []),
      { text: "Cancel", style: "cancel" as const },
    ]);

  // ask before taking a testimony off the wall
  const confirmRemove = (t: Testimony) =>
    Alert.alert("Remove this testimony?", "It comes off the wall for everyone.", [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: () => removeTestimony.mutate(t.id, { onError: failed }) },
    ]);

  return (
    <ScreenView
      footer={
        <Button
          label="Share a testimony"
          icon={AddCircleIcon}
          onPress={() => router.push(`/circles/${circle.id}/new-testimony`)}
        />
      }
    >
      <CenterHeader title={circle.name} tone="soft" />
      <Text accessibilityRole="header" className="mt-xs font-display text-display-l text-text-primary">
        Testimonies
      </Text>
      <Text className="font-sans text-body-m text-text-secondary">What God did for us this month</Text>

      {circle.testimonies.length === 0 ? (
        <View className="items-center gap-sm pt-lg">
          <Lamb pose="praying" height={120} decorative />
          <Text className="text-center font-sans text-body-m text-text-secondary">
            No testimonies yet. When a prayer is answered, tap “Share a testimony” and tell your circle.
          </Text>
        </View>
      ) : null}

      {circle.testimonies.map((t) => {
        const author = circle.members.find((m) => m.id === t.memberId);
        const name = t.memberId === ME ? me.name : (author?.name ?? "Someone");
        const said = !!t.saidAmen;
        const canRemove = t.memberId === ME || manager;
        return (
          <Pressable
            key={t.id}
            onLongPress={canRemove ? () => confirmRemove(t) : undefined}
            accessibilityHint={canRemove ? "Long press to remove" : undefined}
            className="gap-sm rounded-md bg-bg-card p-4"
          >
            <View className="flex-row items-center gap-sm">
              <MemberAvatar name={name} color={author?.color ?? "green"} />
              <View className="flex-1">
                <Text className="font-sans-semibold text-label-m text-text-primary">{name}</Text>
                <Text className="font-sans text-caption text-text-secondary">{relativeDay(new Date(t.date))}</Text>
              </View>
              {t.memberId === ME ? null : <MoreButton label={`More for ${name}'s testimony`} onPress={() => openMenu(t)} />}
            </View>
            <Chip label={`Answered · ${t.answered}`} icon={<CheckCircleIcon size={12} color={green} />} />
            <Text className="font-sans text-[15px] leading-[22px] text-text-primary">{t.text}</Text>
            <Pressable
              onPress={() => toggleAmen.mutate({ testimonyId: t.id, said }, { onError: failed })}
              disabled={toggleAmen.isPending}
              accessibilityRole="button"
              accessibilityState={{ selected: said }}
              accessibilityLabel={`Amen, ${t.amens}`}
              className={`flex-row items-center gap-xs self-start rounded-full px-md py-1.5 active:opacity-70 ${
                said ? "bg-chip-orange-bg" : "bg-bg-muted"
              }`}
            >
              <HandHeartIcon size={18} color={said ? orange : ink} />
              <Text
                className={`font-sans-semibold text-label-m ${said ? "text-chip-orange-text" : "text-text-primary"}`}
              >
                Amen · {t.amens}
              </Text>
            </Pressable>
          </Pressable>
        );
      })}

      {circle.testimoniesNextCursor ? (
        <Text
          onPress={older.isPending ? undefined : () => older.mutate(undefined, { onError: failed })}
          accessibilityRole="button"
          suppressHighlighting
          className="text-center font-sans-semibold text-[13px] text-brand-green"
        >
          {older.isPending ? "Loading…" : "Show older testimonies"}
        </Text>
      ) : null}
    </ScreenView>
  );
}
