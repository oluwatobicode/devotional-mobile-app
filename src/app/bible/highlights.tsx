import { BookmarkIcon } from "@solar-icons/react-native/bold/bookmark";
import { router } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";

import { HIGHLIGHT_STYLE } from "@/components/bible/highlight-styles";
import { Segmented } from "@/components/bible/Segmented";
import { Button } from "@/components/Button";
import { CenterHeader } from "@/components/CenterHeader";
import { Lamb } from "@/components/Lamb";
import { ScreenView } from "@/components/Screen";
import { useThemeColor } from "@/hooks/useThemeColor";
import { chapterHref, chapterName, getVerse, HIGHLIGHT_COLORS, type HighlightColor, type VerseRef, verseKey, verseName } from "@/lib/bible";
import { relativeDay } from "@/lib/dates";
import { useBible } from "@/stores/bible";

type Tab = "highlights" | "bookmarks";

/** Open the reader at this verse. */
const openVerse = (v: VerseRef) =>
  router.push({ pathname: "/bible/[book]/[chapter]", params: { book: v.book, chapter: v.chapter, verse: v.verse } });

// Figma 3.10 · Highlights & bookmarks (3.11 when empty)
export default function HighlightsScreen() {
  const highlights = useBible((s) => s.highlights);
  const bookmarks = useBible((s) => s.bookmarks);
  const [tab, setTab] = useState<Tab>("highlights");
  // null = all colours.
  const [colour, setColour] = useState<HighlightColor | null>(null);

  const shownHighlights = colour ? highlights.filter((h) => h.color === colour) : highlights;
  const isEmpty = tab === "highlights" ? highlights.length === 0 : bookmarks.length === 0;

  return (
    <ScreenView>
      <CenterHeader title="Library" tone="soft" />
      <Text accessibilityRole="header" className="font-display text-display-l text-text-primary">
        Highlights
      </Text>

      <Segmented
        options={[
          { id: "highlights", label: `Highlights · ${highlights.length}` },
          { id: "bookmarks", label: `Bookmarks · ${bookmarks.length}` },
        ]}
        value={tab}
        onChange={setTab}
      />

      {isEmpty ? (
        <EmptyState tab={tab} />
      ) : tab === "highlights" ? (
        <>
          <ColourFilter value={colour} onChange={setColour} />
          {shownHighlights.length === 0 ? (
            <Text className="py-md text-center font-sans text-body-m text-text-secondary">
              No {HIGHLIGHT_STYLE[colour ?? "tint-prayer"].label.toLowerCase()} highlights.
            </Text>
          ) : (
            shownHighlights.map((h) => (
              <VerseCard key={verseKey(h)} verse={h} at={h.at} stripe={HIGHLIGHT_STYLE[h.color].bg} kind="highlight" />
            ))
          )}
        </>
      ) : (
        bookmarks.map((b) => <VerseCard key={verseKey(b)} verse={b} at={b.at} kind="bookmark" />)
      )}
    </ScreenView>
  );
}

function ColourFilter({ value, onChange }: { value: HighlightColor | null; onChange: (c: HighlightColor | null) => void }) {
  return (
    <View className="flex-row items-center gap-2">
      <Pressable
        onPress={() => onChange(null)}
        accessibilityRole="button"
        accessibilityState={{ selected: value === null }}
        className={`rounded-full px-md py-[7px] ${value === null ? "bg-brand-ink" : "border border-border-default bg-bg-card"}`}
      >
        <Text className={`font-sans-semibold text-[13px] ${value === null ? "text-text-on-dark" : "text-text-primary"}`}>
          All
        </Text>
      </Pressable>
      {HIGHLIGHT_COLORS.map((c) => {
        const selected = value === c;
        return (
          <Pressable
            key={c}
            onPress={() => onChange(selected ? null : c)}
            accessibilityRole="button"
            accessibilityLabel={`Only ${HIGHLIGHT_STYLE[c].label.toLowerCase()} highlights`}
            accessibilityState={{ selected }}
            className={`size-[30px] rounded-full ${HIGHLIGHT_STYLE[c].bg} ${
              selected ? "border-2 border-text-primary" : "border border-border-default"
            }`}
          />
        );
      })}
    </View>
  );
}

function VerseCard({
  verse,
  at,
  stripe,
  kind,
}: {
  verse: VerseRef;
  at: string;
  /** Highlight colour class for the bar on the left. */
  stripe?: string;
  kind: "highlight" | "bookmark";
}) {
  const setHighlight = useBible((s) => s.setHighlight);
  const toggleBookmark = useBible((s) => s.toggleBookmark);
  const bible = useThemeColor("track-bible");
  const name = verseName(verse);

  // Long-press to remove, with a check first.
  const remove = () =>
    Alert.alert(`Remove ${kind}?`, name, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () => (kind === "highlight" ? setHighlight(verse, null) : toggleBookmark(verse)),
      },
    ]);

  return (
    <Pressable
      onPress={() => openVerse(verse)}
      onLongPress={remove}
      accessibilityRole="button"
      accessibilityLabel={`${name}. Open in the Bible`}
      accessibilityHint={`Long press to remove the ${kind}`}
      className="flex-row gap-3 overflow-hidden rounded-[16px] bg-bg-card py-3 pr-md active:opacity-80"
    >
      {/* Bar on the left: the highlight colour, or Bible blue for bookmarks. */}
      <View className={`w-1.5 self-stretch ${stripe ?? "bg-tint-bible"}`} />
      <View className="flex-1 gap-[3px]">
        <View className="flex-row items-center justify-between gap-sm">
          <View className="flex-row items-center gap-1">
            {kind === "bookmark" ? <BookmarkIcon size={14} color={bible} /> : null}
            <Text className="font-sans-semibold text-label-m text-text-primary">{name}</Text>
          </View>
          <Text className="font-sans text-caption text-text-secondary">{relativeDay(new Date(at))}</Text>
        </View>
        <Text numberOfLines={3} className="font-scripture text-[14px] leading-[24px] text-text-secondary">
          &quot;{getVerse(verse) ?? ""}&quot;
        </Text>
      </View>
    </Pressable>
  );
}

// Figma 3.11 · Highlights · empty
function EmptyState({ tab }: { tab: Tab }) {
  const current = useBible((s) => s.current);
  return (
    <>
      <View className="items-center gap-sm px-sm pt-[30px]">
        <Lamb pose="bookworm" height={180} decorative />
        <Text className="text-center font-display-bold text-heading-m text-text-primary">
          {tab === "highlights" ? "No highlights yet" : "No bookmarks yet"}
        </Text>
        <Text className="text-center font-sans text-body-m text-text-secondary">
          While reading, tap a verse and pick a colour. Your highlights and bookmarks will live here.
        </Text>
      </View>
      <Button label={`Open ${chapterName(current)}`} variant="secondary" onPress={() => router.push(chapterHref(current))} />
    </>
  );
}
