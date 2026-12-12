import { ShareIcon } from "@solar-icons/react-native/linear/share";
import { router } from "expo-router";
import { Pressable, Share, Text, View } from "react-native";

import { useThemeColor } from "@/hooks/useThemeColor";

type Verse = { text: string; ref: string };

// The green "Verse of the day" card on Today. Tapping it opens the full screen (Figma 2.12).
export function VerseCard({ verse }: { verse: Verse }) {
  const onDark = useThemeColor("text-on-dark");

  const share = () => Share.share({ message: `"${verse.text}" (${verse.ref}, KJV)` });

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
        {/* A Pressable inside a Pressable: tapping the icon shares and does not open the screen. */}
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
      <Text className="font-sans-semibold text-[13px] text-text-on-dark">{verse.ref} (KJV)</Text>
    </Pressable>
  );
}
