import { Alert, Pressable, Text, View } from "react-native";

import { type PrayerPoint, isAnswered, usePrayer } from "@/stores/prayer";

/** One prayer point with its verse chips (Figma "Prayer point row"). Long-press to remove. */
export function PrayerPointRow({ point }: { point: PrayerPoint }) {
  const removePoint = usePrayer((s) => s.removePoint);
  const removeVerse = usePrayer((s) => s.removeVerse);

  // Answered points are done: they no longer show on the prayer timer's list.
  if (isAnswered(point)) return null;

  const confirmRemove = () =>
    Alert.alert("Remove prayer point?", point.text, [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: () => removePoint(point.id) },
    ]);

  return (
    <Pressable
      onLongPress={confirmRemove}
      accessibilityHint="Long press to remove"
      className="gap-1.5 rounded-[16px] bg-bg-app px-3 py-2.5"
    >
      <Text className="font-sans text-[15px] text-text-primary">{point.text}</Text>
      {point.verses.length > 0 ? (
        <View className="flex-row flex-wrap items-center gap-1.5">
          {point.verses.map((verse) => (
            <Pressable
              key={verse.ref}
              disabled={!verse.suggested}
              onPress={() => removeVerse(point.id, verse.ref)}
              accessibilityLabel={verse.suggested ? `${verse.ref}, suggested. Tap to remove` : verse.ref}
              className="rounded-full bg-tint-bible px-2.5 py-0.5"
            >
              <Text className="font-sans text-caption text-chip-blue-text">{verse.ref}</Text>
            </Pressable>
          ))}
          {point.verses.some((v) => v.suggested) ? (
            <Text className="font-sans text-[11px] text-text-secondary">
              AI suggestion · tap to remove
            </Text>
          ) : null}
        </View>
      ) : null}
    </Pressable>
  );
}
