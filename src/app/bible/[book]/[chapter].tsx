import { CheckCircleIcon } from "@solar-icons/react-native/bold/check-circle";
import { PauseIcon } from "@solar-icons/react-native/bold/pause";
import { PlayIcon } from "@solar-icons/react-native/bold/play";
import { AltArrowDownIcon } from "@solar-icons/react-native/linear/alt-arrow-down";
import { AltArrowLeftIcon } from "@solar-icons/react-native/linear/alt-arrow-left";
import { AltArrowRightIcon } from "@solar-icons/react-native/linear/alt-arrow-right";
import { MusicNoteIcon } from "@solar-icons/react-native/linear/music-note";
import { TextFormatIcon } from "@solar-icons/react-native/linear/text-format";
import * as Haptics from "expo-haptics";
import * as Speech from "expo-speech";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  Text,
  View,
} from "react-native";
import Animated, { FadeInUp, FadeOut } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ChapterPicker } from "@/components/bible/ChapterPicker";
import { HIGHLIGHT_STYLE } from "@/components/bible/highlight-styles";
import { VerseActionsSheet } from "@/components/bible/VerseActionsSheet";
import { Button } from "@/components/Button";
import { CenterHeader } from "@/components/CenterHeader";
import { ScreenView } from "@/components/Screen";
import { type ReaderVerse, useChapterText } from "@/hooks/bible/useBibleText";
import { useCompleteTask } from "@/hooks/useCompleteTask";
import { useThemeColor } from "@/hooks/useThemeColor";
import {
  chapterName,
  getBook,
  getChapter,
  getSection,
  nextChapter,
  type Position,
  prevChapter,
  type VerseRef,
} from "@/lib/bible";
import { apiMessage } from "@/lib/apiMessage";
import { useBible } from "@/stores/bible";
import { useBibleVersion } from "@/stores/bible-version";

const TEXT_SIZES = {
  normal: { fontSize: 17, lineHeight: 29 },
  large: { fontSize: 20, lineHeight: 34 },
};

const SPEEDS = [1, 1.25, 1.5, 0.75];

type ReaderParams = {
  book: string;
  chapter: string;
  verse?: string;
  readBook?: string;
  readChapter?: string;
};

// bible reader page
export default function ReaderScreen() {
  const params = useLocalSearchParams<ReaderParams>();
  const bookId = params.book.toUpperCase();
  const chapter = Number(params.chapter);
  const pos: Position = { book: bookId, chapter };
  const targetVerse = params.verse ? Number(params.verse) : null;

  const book = getBook(bookId);
  const section = book ? getSection(book.section) : undefined;
  const text = useChapterText(pos);
  const verses = text.verses;
  const prev = prevChapter(pos);
  const next = nextChapter(pos);

  const insets = useSafeAreaInsets();
  const ink = useThemeColor("text-primary");
  const onDark = useThemeColor("text-on-dark");
  const floatingShadow = useThemeColor("shadow-floating");
  const green = useThemeColor("brand-green");
  const teal = useThemeColor("accent-teal");

  const open = useBible((s) => s.open);
  const markRead = useBible((s) => s.markRead);
  const largeText = useBible((s) => s.largeText);
  const toggleLargeText = useBible((s) => s.toggleLargeText);
  const unmarkRead = useBible((s) => s.unmarkRead);
  const highlights = useBible((s) => s.highlights);
  const setVersion = useBibleVersion((s) => s.setVersion);
  const completeTask = useCompleteTask();

  const [progress, setProgress] = useState(0);
  const [speaking, setSpeaking] = useState<number | null>(null);
  const [speed, setSpeed] = useState(1);
  const [sheetVerse, setSheetVerse] = useState<VerseRef | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [toast, setToast] = useState<Position | null>(() =>
    params.readBook && params.readChapter ? { book: params.readBook, chapter: Number(params.readChapter) } : null,
  );
  const [readAtOpen] = useState(() => useBible.getState().read[bookId]?.includes(chapter) ?? false);

  const finished = useRef(false);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const verseY = useRef<number[]>([]);
  const jumpedToVerse = useRef(false);
  const speedRef = useRef(1);

  const exists = getChapter(pos) !== undefined;
  useEffect(() => {
    if (exists) open({ book: bookId, chapter });
  }, [exists, bookId, chapter, open]);

  useEffect(() => () => void Speech.stop(), []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  if (!book || !section || !exists) {
    return (
      <ScreenView>
        <CenterHeader title="Bible" tone="soft" />
        <Text className="mt-xl text-center font-sans text-body-m text-text-secondary">
          This chapter could not be found.
        </Text>
      </ScreenView>
    );
  }

  // mark the chapter read
  const finish = () => {
    if (finished.current) return false;
    finished.current = true;
    markRead(pos);
    return completeTask("bible");
  };

  // track scroll progress
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!verses) return;
    const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
    const scrollable = contentSize.height - layoutMeasurement.height;
    const p = scrollable > 0 ? Math.min(1, Math.max(0, contentOffset.y / scrollable)) : 1;
    setProgress(Math.round(p * 100) / 100);
    if (p > 0.98 && finish()) router.push("/full-day");
  };

  // go to a chapter
  const goTo = (p: Position | undefined, justRead?: Position) => {
    if (!p) return;
    Speech.stop();
    router.replace({
      pathname: "/bible/[book]/[chapter]",
      params: {
        book: p.book,
        chapter: p.chapter,
        ...(justRead ? { readBook: justRead.book, readChapter: justRead.chapter } : {}),
      },
    });
  };

  // go to the next chapter
  const onNext = () => {
    const fullDay = finish();
    goTo(next, readAtOpen ? undefined : pos);
    if (fullDay) router.push("/full-day");
  };

  // pick a chapter
  const onPick = (p: Position) => {
    setPickerOpen(false);
    if (p.book !== bookId || p.chapter !== chapter) goTo(p);
  };

  // undo marking read
  const undoRead = () => {
    if (toast) unmarkRead(toast);
    setToast(null);
  };

  // open the verse actions
  const openVerse = (v: ReaderVerse) => {
    Haptics.selectionAsync();
    setSheetVerse({ book: bookId, chapter, verse: v.number });
  };

  // change the read-aloud speed
  const cycleSpeed = () => {
    const nextSpeed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
    speedRef.current = nextSpeed;
    setSpeed(nextSpeed);
  };

  // read verses aloud from i
  const speakFrom = (i: number) => {
    if (!verses) return;
    if (i >= verses.length) {
      setSpeaking(null);
      if (finish()) router.push("/full-day");
      return;
    }
    setSpeaking(i);
    const y = verseY.current[i];
    if (y !== undefined) scrollRef.current?.scrollTo({ y: Math.max(0, y - 120), animated: true });
    Speech.speak(verses[i].text, { language: "en-US", rate: speedRef.current, onDone: () => speakFrom(i + 1) });
  };

  // start or stop reading aloud
  const togglePlay = () => {
    if (speaking === null) return verses ? speakFrom(0) : undefined;
    Speech.stop();
    setSpeaking(null);
  };

  const size = largeText ? TEXT_SIZES.large : TEXT_SIZES.normal;
  const controlsBottom = insets.bottom > 0 ? insets.bottom : 24;
  const floating = { boxShadow: `0px 6px 18px 0px ${floatingShadow}` };
  const colourOf = new Map(
    highlights.filter((h) => h.book === bookId && h.chapter === chapter).map((h) => [h.verse, h.color]),
  );

  return (
    <View className="flex-1 bg-bg-app">
      <View className="h-[27px] flex-row items-center gap-md px-6" style={{ marginTop: insets.top + 10 }}>
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace("/library"))}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          className="active:opacity-60"
        >
          <AltArrowLeftIcon size={24} color={ink} />
        </Pressable>
        <View
          className="h-1.5 flex-1 overflow-hidden rounded-[3px] bg-border-default"
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}
        >
          <View className="h-full rounded-[3px] bg-track-bible" style={{ width: `${progress * 100}%` }} />
        </View>
        <Pressable
          onPress={() => router.push("/bible/translation")}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`Translation ${text.abbreviation}. Change translation`}
          className="h-[27px] justify-center rounded-[14px] bg-bg-muted px-[10px] active:opacity-70"
        >
          <Text className="font-sans-semibold text-caption text-text-primary">{text.abbreviation}</Text>
        </Pressable>
        <Pressable
          onPress={toggleLargeText}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={largeText ? "Smaller text" : "Larger text"}
          className="active:opacity-60"
        >
          <TextFormatIcon size={22} color={ink} />
        </Pressable>
      </View>

      <ScrollView
        ref={scrollRef}
        onScroll={onScroll}
        scrollEventThrottle={32}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: 22, paddingBottom: 140 + controlsBottom }}
        contentContainerClassName="gap-[10px] px-6"
      >
        <Pressable
          onPress={() => setPickerOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={`${book.name} chapter ${chapter}. Choose another chapter`}
          className="mb-1 gap-0.5 self-start active:opacity-70"
        >
          <Text className="font-sans-semibold text-overline uppercase text-track-bible">
            {section.name} · {book.name}
          </Text>
          <View className="flex-row items-center gap-1.5">
            <Text accessibilityRole="header" className="font-display text-[34px] text-text-primary">
              Chapter {chapter}
            </Text>
            <AltArrowDownIcon size={22} color={ink} />
          </View>
        </Pressable>

        {text.isLoading ? (
          <Text className="pt-md font-sans text-body-m text-text-secondary">Loading {text.abbreviation}…</Text>
        ) : null}

        {text.error ? (
          <ChapterError
            error={text.error}
            onRetry={text.retry}
            onKjv={() => setVersion(null)}
          />
        ) : null}

        {(verses ?? []).map((verse, i) => {
          const isSpeaking = speaking === i;
          const colour = colourOf.get(verse.number);
          const box = isSpeaking ? "rounded-sm bg-reader-now-reading" : colour ? `rounded-[8px] ${HIGHLIGHT_STYLE[colour].bg}` : "";
          const number = isSpeaking ? "text-chip-blue-text" : colour ? HIGHLIGHT_STYLE[colour].number : "text-track-bible";
          return (
            <Pressable
              key={`${verse.number}-${i}`}
              onPress={() => openVerse(verse)}
              onLongPress={() => openVerse(verse)}
              accessibilityHint="Opens highlight, bookmark and share"
              onLayout={(e) => {
                verseY.current[i] = e.nativeEvent.layout.y;
                const hit =
                  targetVerse !== null && targetVerse >= verse.number && targetVerse <= (verse.endNumber ?? verse.number);
                if (hit && !jumpedToVerse.current) {
                  jumpedToVerse.current = true;
                  const y = e.nativeEvent.layout.y;
                  requestAnimationFrame(() => scrollRef.current?.scrollTo({ y: Math.max(0, y - 120), animated: true }));
                }
              }}
              className={`-mx-1.5 px-1.5 ${box}`}
            >
              {isSpeaking ? <View className="absolute bottom-1 left-0 top-1 w-[3px] rounded-[2px] bg-track-bible" /> : null}
              <Text className="font-scripture text-text-primary" style={size}>
                <Text className={`font-sans-semibold text-[11px] ${number}`}>
                  {verse.endNumber ? `${verse.number}-${verse.endNumber}` : verse.number}{" "}
                </Text>
                {verse.text}
              </Text>
            </Pressable>
          );
        })}

        {text.copyright ? (
          <Text className="pt-lg font-sans text-caption text-text-secondary">{text.copyright}</Text>
        ) : null}
      </ScrollView>

      {speaking !== null ? (
        <View
          className="absolute left-6 right-6 h-12 flex-row items-center gap-sm overflow-hidden rounded-[16px] border border-surface-floating-border bg-surface-floating pl-md pr-sm"
          style={[floating, { bottom: controlsBottom + 88 + 12 }]}
        >
          <MusicNoteIcon size={18} color={green} />
          <Text className="flex-1 font-sans-semibold text-[13px] text-text-primary">{text.abbreviation} · Audio</Text>
          <Text className="font-sans text-caption text-text-secondary">
            Verse {verses?.[speaking]?.number ?? speaking + 1} of {verses?.length ?? 0}
          </Text>
          <Pressable
            onPress={cycleSpeed}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={`Reading speed ${speed} times. Change speed`}
            className="rounded-full bg-chip-green-bg px-sm py-1 active:opacity-70"
          >
            <Text className="font-sans-semibold text-caption text-chip-green-text">{speed.toFixed(speed % 1 ? 2 : 1)}x</Text>
          </Pressable>
          <View className="absolute bottom-0 left-0 right-0 h-[3px] bg-border-default">
            <View className="h-full bg-brand-green" style={{ width: `${((speaking + 1) / (verses?.length || 1)) * 100}%` }} />
          </View>
        </View>
      ) : null}

      <View
        pointerEvents="box-none"
        className="absolute left-6 right-6 flex-row items-center justify-between"
        style={{ bottom: controlsBottom }}
      >
        <Pressable
          onPress={() => goTo(prev)}
          disabled={!prev}
          accessibilityRole="button"
          accessibilityLabel="Previous chapter"
          className={`size-14 items-center justify-center rounded-full border border-surface-floating-border bg-surface-floating active:opacity-70 ${prev ? "" : "opacity-40"}`}
          style={floating}
        >
          <AltArrowLeftIcon size={26} strokeWidth={2.6} color={ink} />
        </Pressable>
        <Pressable
          onPress={togglePlay}
          accessibilityRole="button"
          accessibilityLabel={speaking === null ? "Read this chapter aloud" : "Stop reading aloud"}
          className="size-[88px] items-center justify-center rounded-full bg-brand-green-fill active:opacity-90"
          style={floating}
        >
          {speaking === null ? <PlayIcon size={36} color={onDark} /> : <PauseIcon size={36} color={onDark} />}
        </Pressable>
        <Pressable
          onPress={onNext}
          disabled={!next}
          accessibilityRole="button"
          accessibilityLabel="Next chapter"
          className={`size-14 items-center justify-center rounded-full border border-surface-floating-border bg-surface-floating active:opacity-70 ${next ? "" : "opacity-40"}`}
          style={floating}
        >
          <AltArrowRightIcon size={26} strokeWidth={2.6} color={ink} />
        </Pressable>
      </View>

      {toast ? (
        <Animated.View
          entering={FadeInUp.duration(220)}
          exiting={FadeOut.duration(200)}
          accessibilityLiveRegion="polite"
          className="absolute left-[18px] right-[18px] flex-row items-center gap-sm rounded-[16px] bg-brand-ink px-4 py-md"
          style={{ top: insets.top + 46 }}
        >
          <CheckCircleIcon size={22} color={teal} />
          <Text className="flex-1 font-sans-semibold text-label-m text-text-on-dark">
            {toast.book === bookId ? `Chapter ${toast.chapter}` : chapterName(toast)} marked as read
          </Text>
          <Pressable onPress={undoRead} hitSlop={10} accessibilityRole="button" accessibilityLabel="Undo, mark as unread">
            <Text className="font-sans-semibold text-[13px] text-accent-teal">Undo</Text>
          </Pressable>
        </Animated.View>
      ) : null}

      <VerseActionsSheet
        verse={sheetVerse}
        text={verses?.find((v) => v.number === sheetVerse?.verse)?.text}
        version={text.abbreviation}
        onClose={() => setSheetVerse(null)}
      />
      <ChapterPicker visible={pickerOpen} current={pos} onClose={() => setPickerOpen(false)} onPick={onPick} />
    </View>
  );
}

// message when an online chapter can't be shown
function ChapterError({ error, onRetry, onKjv }: { error: unknown; onRetry: () => void; onKjv: () => void }) {
  return (
    <View className="gap-sm rounded-md bg-bg-card p-md">
      <Text className="font-sans text-body-m text-text-primary">
        {apiMessage(error, "This translation can't be loaded right now. Please try again, or read the KJV.")}
      </Text>
      <Button label="Read KJV" onPress={onKjv} />
      <Button label="Try again" variant="secondary" onPress={onRetry} />
    </View>
  );
}
