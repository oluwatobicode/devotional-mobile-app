import { AltArrowRightIcon } from "@solar-icons/react-native/linear/alt-arrow-right";
import { BookIcon } from "@solar-icons/react-native/linear/book";
import { CalendarIcon } from "@solar-icons/react-native/linear/calendar";
import { PlayIcon } from "@solar-icons/react-native/bold/play";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { LibraryHeader } from "@/components/bible/LibraryHeader";
import { Lamb } from "@/components/Lamb";
import { OfflinePill } from "@/components/states/Offline";
import { LibrarySkeleton } from "@/components/states/skeletons";
import { TabScreen } from "@/components/TabScreen";
import type { Testament } from "@/data/bible-sections";
import { TESTAMENT_NAMES } from "@/data/bible-sections";
import { useActivePlan } from "@/hooks/useActivePlan";
import { useHydrated } from "@/hooks/useHydrated";
import { useIsOnline } from "@/hooks/useIsOnline";
import { useThemeColor } from "@/hooks/useThemeColor";
import {
  booksInTestament,
  chapterHref,
  chapterName,
  countChapters,
  countRead,
  getBook,
  readingMinutes,
} from "@/lib/bible";
import { relativeDay } from "@/lib/dates";
import { useBible } from "@/stores/bible";

// Figma 3.1 · Library · Bible
export default function LibraryBibleScreen() {
  const current = useBible((s) => s.current);
  const recent = useBible((s) => s.recent);
  const bible = useThemeColor("track-bible");
  const book = getBook(current.book);
  const total = book?.chapters ?? 1;
  const online = useIsOnline();
  // Skeleton (Figma 11.4) until reading progress has loaded.
  const ready = useHydrated(useBible);

  if (!ready) return <LibrarySkeleton />;

  return (
    <TabScreen>
      {online ? null : <OfflinePill />}
      <LibraryHeader active="bible" />

      {/* Continue reading */}
      <Pressable
        onPress={() => router.push(chapterHref(current))}
        accessibilityRole="button"
        accessibilityLabel={`Continue reading ${chapterName(current)}`}
        className="flex-row items-center gap-2 rounded-lg bg-track-bible py-lg pl-5 pr-lg active:opacity-90"
      >
        <View className="flex-1 items-start gap-xs">
          <Text className="font-sans text-caption text-text-on-fill">Continue reading</Text>
          <Text numberOfLines={1} className="font-display-bold text-heading-m text-text-on-fill">
            {chapterName(current)}
          </Text>
          <Text className="font-sans text-caption text-text-on-fill">
            Chapter {current.chapter} of {total} · about {readingMinutes(current)} min
          </Text>
          <View className="h-1.5 w-[170px] overflow-hidden rounded-[3px] bg-alpha-white-30">
            <View
              className="h-full rounded-[3px] bg-text-on-dark"
              style={{ width: `${(current.chapter / total) * 100}%` }}
            />
          </View>
          <View className="flex-row items-center gap-xs rounded-full bg-bg-card py-2 pl-3 pr-md">
            <PlayIcon size={14} color={bible} />
            <Text className="font-sans-semibold text-[13px] text-track-bible">Read</Text>
          </View>
        </View>
        <Lamb pose="bookworm" height={112} decorative />
      </Pressable>

      <TestamentCard testament="old" />
      <TestamentCard testament="new" />

      <PlansLink />

      {recent.length > 0 ? (
        <>
          <Text className="mt-1 font-sans-semibold text-overline uppercase text-text-secondary">
            Recently read
          </Text>
          <View className="flex-row gap-2">
            {recent.slice(0, 3).map((r) => (
              <Pressable
                key={`${r.book}-${r.chapter}`}
                onPress={() => router.push(chapterHref(r))}
                accessibilityRole="button"
                className="flex-1 gap-0.5 rounded-[14px] bg-bg-card px-3 py-sm active:opacity-80"
              >
                <Text numberOfLines={1} className="font-sans-semibold text-label-m text-text-primary">
                  {chapterName(r)}
                </Text>
                <Text className="font-sans text-caption text-text-secondary">
                  {relativeDay(new Date(r.at))}
                </Text>
              </Pressable>
            ))}
            {/* Keep cards the same width when there are fewer than 3. */}
            {Array.from({ length: Math.max(0, 3 - recent.length) }, (_, i) => (
              <View key={i} className="flex-1" />
            ))}
          </View>
        </>
      ) : null}
    </TabScreen>
  );
}

const TESTAMENT_STYLE = {
  old: { box: "bg-chip-blue-bg", icon: "track-bible", percent: "text-track-bible", fill: "bg-track-bible" },
  new: { box: "bg-chip-green-bg", icon: "brand-green", percent: "text-brand-green", fill: "bg-accent-teal" },
} as const;

function TestamentCard({ testament }: { testament: Testament }) {
  const read = useBible((s) => s.read);
  const style = TESTAMENT_STYLE[testament];
  const iconColor = useThemeColor(style.icon);
  const secondary = useThemeColor("text-secondary");

  const books = booksInTestament(testament);
  const chapters = countChapters(books);
  const done = countRead(read, books);
  const percent = Math.round((done / chapters) * 100);

  return (
    <Pressable
      onPress={() => router.push("/library/bible")}
      accessibilityRole="button"
      accessibilityLabel={`${TESTAMENT_NAMES[testament]}, ${percent}% read`}
      className="gap-sm rounded-md bg-bg-card p-4 active:opacity-80"
    >
      <View className="flex-row items-center gap-3">
        <View className={`size-[42px] items-center justify-center rounded-sm ${style.box}`}>
          <BookIcon size={22} color={iconColor} />
        </View>
        <View className="flex-1 gap-0.5">
          <Text className="font-sans-bold text-heading-s text-text-primary">{TESTAMENT_NAMES[testament]}</Text>
          <Text className="font-sans text-caption text-text-secondary">
            {books.length} books · {done} of {chapters} chapters
          </Text>
        </View>
        <Text className={`font-sans-semibold text-label-m ${style.percent}`}>{percent}%</Text>
        <AltArrowRightIcon size={20} color={secondary} />
      </View>
      <View className="h-1.5 overflow-hidden rounded-[3px] bg-bg-muted">
        {/* At least a sliver, so a started testament never looks empty. */}
        <View
          className={`h-full rounded-[3px] ${style.fill}`}
          style={{ width: `${done > 0 ? Math.max(2, (done / chapters) * 100) : 0}%` }}
        />
      </View>
    </Pressable>
  );
}

/** Opens the reading plans (Figma 3.12). Shows the plan in progress, if any. */
function PlansLink() {
  const active = useActivePlan();
  const bible = useThemeColor("track-bible");
  const secondary = useThemeColor("text-secondary");
  const detail =
    active && !active.finished
      ? `${active.plan.title} · day ${active.day} of ${active.plan.days.length}`
      : "Daily readings to keep you going";

  return (
    <Pressable
      onPress={() => router.push("/bible/plans")}
      accessibilityRole="button"
      accessibilityLabel={`Reading plans. ${detail}`}
      className="flex-row items-center gap-3 rounded-md bg-bg-card p-4 active:opacity-80"
    >
      <View className="size-[42px] items-center justify-center rounded-sm bg-chip-blue-bg">
        <CalendarIcon size={22} color={bible} />
      </View>
      <View className="flex-1 gap-0.5">
        <Text className="font-sans-bold text-heading-s text-text-primary">Reading plans</Text>
        <Text numberOfLines={1} className="font-sans text-caption text-text-secondary">
          {detail}
        </Text>
      </View>
      <AltArrowRightIcon size={20} color={secondary} />
    </Pressable>
  );
}
