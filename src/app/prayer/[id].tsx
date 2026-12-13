import { CheckCircleIcon } from "@solar-icons/react-native/bold/check-circle";
import { HandHeartIcon } from "@solar-icons/react-native/linear/hand-heart";
import { UsersGroupRoundedIcon } from "@solar-icons/react-native/linear/users-group-rounded";
import { TrashBinMinimalisticIcon } from "@solar-icons/react-native/linear/trash-bin-minimalistic";
import { router, useLocalSearchParams } from "expo-router";
import { Alert, Pressable, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { CenterHeader } from "@/components/CenterHeader";
import { ScreenView } from "@/components/Screen";
import { TextLink } from "@/components/TextLink";
import { openRef, parseRef, pointSubtitle, refText, shortDate } from "@/components/prayer/helpers";
import { VerseChip } from "@/components/prayer/VerseChip";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useCircles } from "@/stores/circles";
import { type PrayerVerse, isAnswered, usePrayer } from "@/stores/prayer";

// Prayer point details (no Figma frame: opened from the chevron on a My prayers card).
// Shows the full verses, and is where a point is marked answered or removed.
export default function PrayerPointScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const point = usePrayer((s) => s.points.find((p) => p.id === id));
  const sessions = usePrayer((s) => s.sessions);
  const removePoint = usePrayer((s) => s.removePoint);
  const reopenPoint = usePrayer((s) => s.reopenPoint);
  const circles = useCircles((s) => s.circles);
  const prayer = useThemeColor("chip-orange-text");
  const green = useThemeColor("brand-green");
  const rose = useThemeColor("accent-rose");
  const purple = useThemeColor("chip-purple-text");

  if (!point) {
    return (
      <ScreenView>
        <CenterHeader title="Prayer point" />
        <Text className="text-center font-sans text-body-m text-text-secondary">
          This prayer point was removed.
        </Text>
      </ScreenView>
    );
  }

  const answered = isAnswered(point);
  // Circles where this point was posted as a request (Add prayer point → "Share with a circle").
  const sharedWith = circles.filter((c) => c.requests.some((r) => r.pointId === point.id));

  const confirmRemove = () =>
    Alert.alert("Remove prayer point?", point.text, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () => {
          router.back();
          removePoint(point.id);
        },
      },
    ]);

  const remove = (
    <Pressable
      onPress={confirmRemove}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel="Remove prayer point"
      className="active:opacity-60"
    >
      <TrashBinMinimalisticIcon size={22} color={rose} />
    </Pressable>
  );

  return (
    <ScreenView
      footer={
        answered ? (
          <Button
            label="Edit testimony"
            variant="secondary"
            onPress={() => router.push(`/prayer/answered/${point.id}`)}
          />
        ) : (
          <Button
            label="Mark answered"
            variant="prayer"
            icon={CheckCircleIcon}
            onPress={() => router.push(`/prayer/answered/${point.id}`)}
          />
        )
      }
    >
      <CenterHeader title={answered ? "Answered prayer" : "Prayer point"} right={remove} />

      <View className="gap-2 rounded-md bg-bg-card px-4 py-md">
        <View className="flex-row items-center gap-sm">
          {answered ? <CheckCircleIcon size={24} color={green} /> : <HandHeartIcon size={24} color={prayer} />}
          <Text className="flex-1 font-sans-bold text-heading-s text-text-primary">{point.text}</Text>
        </View>
        <Text className="font-sans text-caption text-text-secondary">{pointSubtitle(point, sessions)}</Text>
      </View>

      {sharedWith.length > 0 ? (
        <View className="flex-row flex-wrap items-center gap-2">
          <UsersGroupRoundedIcon size={18} color={purple} />
          <Text className="font-sans-semibold text-[13px] text-text-secondary">Shared with</Text>
          {sharedWith.map((c) => (
            <Pressable
              key={c.id}
              onPress={() => router.push(`/circles/${c.id}`)}
              accessibilityRole="link"
              accessibilityHint="Opens the circle"
              className="rounded-full bg-chip-purple-bg px-3 py-1 active:opacity-70"
            >
              <Text className="font-sans-semibold text-[12px] text-chip-purple-text">{c.name}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      {answered ? (
        <View className="gap-1 rounded-[16px] bg-chip-green-bg px-4 py-3">
          <Text className="font-sans-semibold text-caption text-chip-green-text">
            Answered {shortDate(new Date(point.answeredAt!))}
          </Text>
          <Text className="font-sans text-body-m text-text-primary">
            {point.testimony || "No testimony written yet."}
          </Text>
          <View className="mt-1 self-start">
            <TextLink onPress={() => reopenPoint(point.id)}>Move back to active</TextLink>
          </View>
        </View>
      ) : null}

      {point.verses.length > 0 ? (
        <>
          <Text className="mt-1 font-sans-semibold text-overline uppercase text-text-secondary">
            Praying with
          </Text>
          {point.verses.map((verse) => (
            <VerseCard key={verse.ref} pointId={point.id} verse={verse} />
          ))}
        </>
      ) : null}
    </ScreenView>
  );
}

/** A verse with its KJV text. Tap to read it in context. */
function VerseCard({ pointId, verse }: { pointId: string; verse: PrayerVerse }) {
  const removeVerse = usePrayer((s) => s.removeVerse);
  const parsed = parseRef(verse.ref);

  return (
    <Pressable
      disabled={!parsed}
      onPress={() => parsed && openRef(parsed)}
      accessibilityRole="button"
      accessibilityHint="Opens the Bible at this verse"
      className="gap-2 rounded-[16px] bg-chip-blue-bg px-md py-3 active:opacity-80"
    >
      <VerseChip reference={verse.ref} tone="white" linked={false} />
      {parsed ? (
        <Text className="font-scripture text-[14px] leading-[24px] text-text-primary">
          &ldquo;{refText(parsed)}&rdquo;
        </Text>
      ) : null}
      {verse.suggested ? (
        <View className="flex-row items-center gap-2">
          <Text className="font-sans text-[11px] text-text-secondary">AI suggestion ·</Text>
          <Pressable onPress={() => removeVerse(pointId, verse.ref)} hitSlop={8} accessibilityRole="button">
            <Text className="font-sans-semibold text-[12px] text-text-primary underline">Remove</Text>
          </Pressable>
        </View>
      ) : null}
    </Pressable>
  );
}
