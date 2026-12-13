import { BookmarkIcon as BookmarkFilledIcon } from "@solar-icons/react-native/bold/bookmark";
import { BookmarkIcon } from "@solar-icons/react-native/linear/bookmark";
import { CloseCircleIcon } from "@solar-icons/react-native/linear/close-circle";
import { CopyIcon } from "@solar-icons/react-native/linear/copy";
import { GalleryIcon } from "@solar-icons/react-native/linear/gallery";
import { HandHeartIcon } from "@solar-icons/react-native/linear/hand-heart";
import * as Clipboard from "expo-clipboard";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { Lamb } from "@/components/Lamb";
import { ScreenView } from "@/components/Screen";
import { useThemeColor } from "@/hooks/useThemeColor";
import { chapterName, sameVerse } from "@/lib/bible";
import { verseOfTheDay, verseRefOf } from "@/lib/verse-of-the-day";
import { useBible } from "@/stores/bible";

/** "Wednesday, 9 December". Built by hand so it looks the same on every phone. */
function longDate(date: Date) {
  const weekday = date.toLocaleDateString("en-GB", { weekday: "long" });
  const dayMonth = date.toLocaleDateString("en-GB", { day: "numeric", month: "long" });
  return `${weekday}, ${dayMonth}`;
}

// Figma 2.12 · Verse of the day (opened by tapping the card on Today)
export default function VerseOfTheDayScreen() {
  const ink = useThemeColor("text-primary");
  const now = new Date();
  const verse = verseOfTheDay(now);
  const ref = verseRefOf(verse);

  const saved = useBible((s) => s.bookmarks.some((b) => sameVerse(b, ref)));
  const toggleBookmark = useBible((s) => s.toggleBookmark);
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await Clipboard.setStringAsync(`"${verse.text}" (${verse.ref}, KJV)`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Reuse the "Share verse as image" screen from the Bible (Figma 3.9).
  const shareImage = () =>
    router.push({ pathname: "/bible/share", params: { book: ref.book, chapter: ref.chapter, verse: ref.verse } });

  // Open the reader at this chapter and scroll to the verse.
  const readChapter = () =>
    router.push({
      pathname: "/bible/[book]/[chapter]",
      params: { book: ref.book, chapter: ref.chapter, verse: ref.verse },
    });

  return (
    <ScreenView>
      <View className="-my-2 h-11 flex-row items-center justify-between">
        <Pressable
          onPress={() => router.back()}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Close"
          className="active:opacity-60"
        >
          <CloseCircleIcon size={26} color={ink} />
        </Pressable>
        <Text className="font-sans-semibold text-[13px] text-text-secondary">{longDate(now)}</Text>
        {/* Empty box the same size as the ✕, so the date stays centred. */}
        <View className="size-[26px]" />
      </View>

      <View className="gap-3 rounded-lg bg-brand-green-fill px-5 py-[22px]">
        <Text accessibilityRole="header" className="font-sans-semibold text-overline uppercase text-text-on-dark">
          Verse of the day
        </Text>
        <Text selectable className="font-scripture text-[22px] leading-[37px] text-text-on-dark">
          {`"${verse.text}"`}
        </Text>
        <Text className="font-sans-semibold text-label-m text-text-on-dark">{verse.ref} (KJV)</Text>
      </View>

      <View className="flex-row gap-2">
        <Action icon={GalleryIcon} label="Share" onPress={shareImage} />
        <Action icon={CopyIcon} label={copied ? "Copied" : "Copy"} onPress={copy} />
        <Action icon={HandHeartIcon} label="Pray this" onPress={() => router.push("/prayer/session")} />
        <Action
          icon={saved ? BookmarkFilledIcon : BookmarkIcon}
          label={saved ? "Saved" : "Save"}
          onPress={() => toggleBookmark(ref)}
          selected={saved}
        />
      </View>

      <View className="flex-row items-start gap-sm rounded-md bg-bg-card p-md">
        <Lamb pose="praying" height={64} decorative />
        <View className="flex-1 gap-1">
          <Text className="font-sans-semibold text-label-m text-text-primary">Today&apos;s thought</Text>
          <Text className="font-sans text-body-m text-text-secondary">{verse.thought}</Text>
        </View>
      </View>

      <Button label={`Read ${chapterName(ref)}`} variant="secondary" onPress={readChapter} />
    </ScreenView>
  );
}

type ActionProps = {
  icon: React.ComponentType<{ size?: number; color?: string }>;
  label: string;
  onPress: () => void;
  selected?: boolean;
};

/** One of the four white tiles under the verse. */
function Action({ icon: Icon, label, onPress, selected }: ActionProps) {
  const ink = useThemeColor("text-primary");
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={selected === undefined ? undefined : { selected }}
      className="flex-1 items-center gap-xs rounded-[16px] bg-bg-card px-xs py-3 active:opacity-80"
    >
      <Icon size={22} color={ink} />
      <Text numberOfLines={1} className="font-sans-semibold text-caption text-text-primary">
        {label}
      </Text>
    </Pressable>
  );
}
