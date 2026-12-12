import { AltArrowRightIcon } from "@solar-icons/react-native/linear/alt-arrow-right";
import { HandHeartIcon } from "@solar-icons/react-native/linear/hand-heart";
import { CheckCircleIcon } from "@solar-icons/react-native/bold/check-circle";
import { router } from "expo-router";
import { Alert, Pressable, Text, View } from "react-native";

import { useThemeColor } from "@/hooks/useThemeColor";
import { type PrayerPoint, isAnswered, usePrayer } from "@/stores/prayer";

import { createdDate, daysBetween, pointSubtitle, shortDate } from "./helpers";
import { VerseChip } from "./VerseChip";

/**
 * One prayer point on the My prayers list (Figma 5.1 "Prayer point").
 * Tap opens it; long-press offers "Mark answered" and "Remove".
 */
export function PrayerCard({ point }: { point: PrayerPoint }) {
  const sessions = usePrayer((s) => s.sessions);
  const removePoint = usePrayer((s) => s.removePoint);
  const prayer = useThemeColor("chip-orange-text");
  const green = useThemeColor("brand-green");
  const secondary = useThemeColor("text-secondary");

  const answered = isAnswered(point);

  const showActions = () =>
    Alert.alert(point.text, undefined, [
      ...(answered
        ? []
        : [{ text: "Mark answered", onPress: () => router.push(`/prayer/answered/${point.id}`) }]),
      { text: "Remove", style: "destructive" as const, onPress: () => removePoint(point.id) },
      { text: "Cancel", style: "cancel" as const },
    ]);

  return (
    <Pressable
      onPress={() => router.push(`/prayer/${point.id}`)}
      onLongPress={showActions}
      accessibilityRole="button"
      accessibilityHint="Long press for more options"
      className="gap-2 rounded-md bg-bg-card px-4 py-md active:opacity-80"
    >
      <View className="flex-row items-center gap-sm">
        {answered ? <CheckCircleIcon size={22} color={green} /> : <HandHeartIcon size={22} color={prayer} />}
        <Text className="flex-1 font-sans-semibold text-[15px] leading-[20px] text-text-primary">
          {point.text}
        </Text>
        <AltArrowRightIcon size={18} color={secondary} />
      </View>

      <View className="flex-row flex-wrap items-center gap-xs">
        {point.verses.slice(0, 1).map((v) => (
          <VerseChip key={v.ref} reference={v.ref} />
        ))}
        <Text className="font-sans text-caption text-text-secondary">
          {answered ? answeredSubtitle(point) : pointSubtitle(point, sessions)}
        </Text>
      </View>

      {answered && point.testimony ? (
        <Text className="rounded-sm bg-chip-green-bg px-3 py-2 font-sans text-[13px] leading-[19px] text-text-primary">
          {point.testimony}
        </Text>
      ) : null}
    </Pressable>
  );
}

/** "Answered 9 Dec · after 19 days" */
function answeredSubtitle(point: PrayerPoint) {
  const answeredAt = new Date(point.answeredAt!);
  const created = createdDate(point);
  const days = created ? ` · after ${daysBetween(created, answeredAt)} days` : "";
  return `Answered ${shortDate(answeredAt)}${days}`;
}
