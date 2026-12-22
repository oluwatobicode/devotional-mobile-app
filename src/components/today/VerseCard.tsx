import { ShareIcon } from "@solar-icons/react-native/linear/share";
import { router } from "expo-router";
import { Pressable, Share, Text, View } from "react-native";

import { useThemeColor } from "@/hooks/useThemeColor";
import { useWordFeedback } from "@/hooks/word/useWordOfTheDay";
import type { DailyVerse } from "@/lib/verse-of-the-day";

type Verse = Pick<DailyVerse, "text" | "ref" | "translation" | "verseId">;

// verse of the day card
export function VerseCard({ verse }: { verse: Verse }) {
  const onDark = useThemeColor("text-on-dark");
  const feedback = useWordFeedback();

  // shares the verse
  const share = async () => {
    const result = await Share.share({ message: `"${verse.text}" (${verse.ref}, ${verse.translation})` });
    if (result.action === Share.sharedAction) feedback(verse.verseId, "shared");
  };

  return (
    <Pressable
      onPress={() => router.push("/verse-of-the-day")}
      accessibilityRole="button"
      accessibilityHint="Opens the verse of the day"
      className="gap-2 rounded-lg bg-brand-green-fill px-lg py-4 active:opacity-90"
    >
      <View className="flex-row items-center justify-between">
        <Text className="font-sans-semibold text-overline uppercase text-text-on-dark">
          Verse of the day
        </Text>
        <Pressable
          onPress={share}
          accessibilityRole="button"
          accessibilityLabel="Share verse"
          hitSlop={12}
        >
          <ShareIcon size={20} color={onDark} />
        </Pressable>
      </View>
      <Text className="font-scripture text-[16px] leading-[27px] text-text-on-dark">
        {`"${verse.text}"`}
      </Text>
      <Text className="font-sans-semibold text-[13px] text-text-on-dark">{verse.ref} ({verse.translation})</Text>
    </Pressable>
  );
}
