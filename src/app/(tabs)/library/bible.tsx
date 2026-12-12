import { AltArrowLeftIcon } from "@solar-icons/react-native/linear/alt-arrow-left";
import { BookBookmarkIcon } from "@solar-icons/react-native/linear/book-bookmark";
import { PlayIcon } from "@solar-icons/react-native/bold/play";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { SectionTile } from "@/components/bible/SectionTile";
import { TabScreen } from "@/components/TabScreen";
import { TESTAMENT_NAMES, type Testament } from "@/data/bible-sections";
import { useThemeColor } from "@/hooks/useThemeColor";
import { chapterHref, chapterName, countRead, getBook, sectionsIn, TOTAL_CHAPTERS } from "@/lib/bible";
import { useBible } from "@/stores/bible";

// Figma 3.2 · Bible · all sections
export default function BibleScreen() {
  const read = useBible((s) => s.read);
  const current = useBible((s) => s.current);
  const ink = useThemeColor("text-primary");
  const bible = useThemeColor("track-bible");
  const onFill = useThemeColor("text-on-fill");
  const total = getBook(current.book)?.chapters ?? 1;

  return (
    <TabScreen>
      <View className="flex-row items-center gap-2">
        <Pressable
          onPress={() => router.back()}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          className="active:opacity-60"
        >
          <AltArrowLeftIcon size={24} color={ink} />
        </Pressable>
        <Text accessibilityRole="header" className="flex-1 font-display text-display-l text-text-primary">
          Bible
        </Text>
        <Text className="font-sans text-[13px] text-text-secondary">
          {countRead(read).toLocaleString("en-GB")} of {TOTAL_CHAPTERS.toLocaleString("en-GB")} chapters
        </Text>
      </View>

      <Pressable
        onPress={() => router.push(chapterHref(current))}
        accessibilityRole="button"
        accessibilityLabel={`Continue reading ${chapterName(current)}`}
        className="h-[81px] flex-row items-center gap-md rounded-[22px] bg-track-bible px-4 active:opacity-90"
      >
        <View className="size-[52px] items-center justify-center rounded-[16px] bg-bg-card">
          <BookBookmarkIcon size={28} color={bible} />
        </View>
        <View className="flex-1 gap-1">
          <Text className="font-sans text-caption text-text-on-fill">Continue reading</Text>
          <Text numberOfLines={1} className="font-display-bold text-heading-m text-text-on-fill">
            {chapterName(current)}
          </Text>
          <View className="h-1.5 overflow-hidden rounded-[3px] bg-alpha-white-30">
            <View
              className="h-full rounded-[3px] bg-bg-card"
              style={{ width: `${(current.chapter / total) * 100}%` }}
            />
          </View>
        </View>
        <PlayIcon size={26} color={onFill} />
      </Pressable>

      <TestamentGrid testament="old" />
      <TestamentGrid testament="new" />
    </TabScreen>
  );
}

function TestamentGrid({ testament }: { testament: Testament }) {
  const sections = sectionsIn(testament);
  // Measure the grid so every tile is exactly a third wide, even in a row of two.
  const [width, setWidth] = useState(0);
  const tileWidth = (width - 20) / 3;

  return (
    <View className="gap-[10px]">
      <Text className="mt-1 font-sans-semibold text-[13px] uppercase tracking-[0.78px] text-text-secondary">
        {TESTAMENT_NAMES[testament]}
      </Text>
      <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} className="flex-row flex-wrap gap-[10px]">
        {width > 0 && sections.map((s) => <SectionTile key={s.id} section={s} width={tileWidth} />)}
      </View>
    </View>
  );
}
