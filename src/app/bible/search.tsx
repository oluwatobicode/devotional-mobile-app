import { AltArrowLeftIcon } from "@solar-icons/react-native/linear/alt-arrow-left";
import { AltArrowRightIcon } from "@solar-icons/react-native/linear/alt-arrow-right";
import { CloseCircleIcon } from "@solar-icons/react-native/linear/close-circle";
import { HandHeartIcon } from "@solar-icons/react-native/linear/hand-heart";
import { MagnifierIcon } from "@solar-icons/react-native/linear/magnifier";
import { router } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useThemeColor } from "@/hooks/useThemeColor";
import {
  chapterHref,
  searchBooks,
  searchVerses,
  verseKey,
  verseName,
  type VerseMatch,
} from "@/lib/bible";
import { useBible } from "@/stores/bible";
import { usePrayer } from "@/stores/prayer";

type Filter = "all" | "bible" | "prayers";

const PAGE = 20;

// bible search page
export default function SearchScreen() {
  const insets = useSafeAreaInsets();
  const ink = useThemeColor("text-primary");
  const secondary = useThemeColor("text-secondary");
  const prayerOrange = useThemeColor("track-prayer");
  const points = usePrayer((s) => s.points);

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [verses, setVerses] = useState<{
    query: string;
    matches: VerseMatch[];
  } | null>(null);
  const [searching, setSearching] = useState(false);
  const [shown, setShown] = useState(PAGE);

  const q = query.trim().toLowerCase();
  const books = searchBooks(query);
  const prayers = q
    ? points.filter(
        (p) =>
          p.text.toLowerCase().includes(q) ||
          p.verses.some((v) => v.ref.toLowerCase().includes(q)),
      )
    : [];
  const verseMatches = verses && verses.query === q ? verses.matches : [];
  const bibleCount = books.length + verseMatches.length;

  // run the search
  const runSearch = () => {
    if (q.length < 2) return;
    setSearching(true);
    setShown(PAGE);
    setTimeout(() => {
      setVerses({ query: q, matches: searchVerses(q) });
      setSearching(false);
    }, 0);
  };

  const showBible = filter !== "prayers";
  const showPrayers = filter !== "bible";

  return (
    <View className="flex-1 bg-bg-app" style={{ paddingTop: insets.top + 8 }}>
      <View className="gap-md px-[22px] pb-md">
        <View className="flex-row items-center gap-sm">
          <Pressable
            onPress={() => router.back()}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <AltArrowLeftIcon size={24} color={ink} />
          </Pressable>
          <View className="flex-1 flex-row items-center gap-sm rounded-full border-[1.5px] border-brand-ink bg-bg-card px-md py-3">
            <MagnifierIcon size={20} color={secondary} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={runSearch}
              placeholder="Search books and verses"
              placeholderTextColor={secondary}
              autoFocus
              autoCorrect={false}
              returnKeyType="search"
              accessibilityLabel="Search"
              className="flex-1 p-0 font-sans text-body-l text-text-primary"
            />
            {query ? (
              <Pressable
                onPress={() => setQuery("")}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Clear search"
              >
                <CloseCircleIcon size={20} color={ink} />
              </Pressable>
            ) : null}
          </View>
        </View>

        {q ? (
          <View className="flex-row gap-2">
            <Pill
              label="All"
              selected={filter === "all"}
              onPress={() => setFilter("all")}
            />
            <Pill
              label={`Bible · ${bibleCount}`}
              selected={filter === "bible"}
              onPress={() => setFilter("bible")}
            />
            <Pill
              label={`Prayers · ${prayers.length}`}
              selected={filter === "prayers"}
              onPress={() => setFilter("prayers")}
            />
          </View>
        ) : null}
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="gap-md px-[22px]"
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      >
        {!q ? (
          <Text className="pt-md text-center font-sans text-body-m text-text-secondary">
            Type a book name, or words from a verse and press Search.
          </Text>
        ) : null}

        {showBible && books.length > 0 ? (
          <>
            <SectionTitle title="Books" />
            <View className="rounded-md bg-bg-card px-4 py-1">
              {books.map((b, i) => (
                <Pressable
                  key={b.id}
                  onPress={() => {
                    const current = useBible.getState().current;
                    router.push(
                      chapterHref({
                        book: b.id,
                        chapter: current.book === b.id ? current.chapter : 1,
                      }),
                    );
                  }}
                  accessibilityRole="button"
                  className={`flex-row items-center py-sm active:opacity-70 ${
                    i < books.length - 1 ? "border-b border-border-default" : ""
                  }`}
                >
                  <View className="flex-1 gap-0.5">
                    <Text className="font-sans-semibold text-[13px] text-track-bible">
                      {b.name}
                    </Text>
                    <Text className="font-sans text-caption text-text-secondary">
                      {b.chapters} chapters
                    </Text>
                  </View>
                  <AltArrowRightIcon size={18} color={secondary} />
                </Pressable>
              ))}
            </View>
          </>
        ) : null}

        {showBible && q.length >= 2 ? (
          <>
            <View className="flex-row items-center justify-between">
              <SectionTitle title="Bible" />
              {verseMatches.length > shown ? (
                <Pressable
                  onPress={() => setShown(shown + PAGE)}
                  hitSlop={8}
                  accessibilityRole="button"
                >
                  <Text className="font-sans-semibold text-[13px] text-brand-green">
                    See {verseMatches.length - shown} more
                  </Text>
                </Pressable>
              ) : null}
            </View>
            {searching ? (
              <ActivityIndicator color={ink} />
            ) : !verses || verses.query !== q ? (
              <Pressable
                onPress={runSearch}
                accessibilityRole="button"
                className="rounded-md bg-bg-card px-4 py-md active:opacity-80"
              >
                <Text className="font-sans-semibold text-label-m text-brand-green">
                  Search verses for “{query.trim()}”
                </Text>
              </Pressable>
            ) : verseMatches.length === 0 ? (
              <Text className="font-sans text-body-m text-text-secondary">
                No verses contain “{query.trim()}”.
              </Text>
            ) : (
              <View className="rounded-md bg-bg-card px-4 py-1">
                {verseMatches.slice(0, shown).map((m, i, list) => (
                  <VerseResult
                    key={verseKey(m)}
                    match={m}
                    query={q}
                    last={i === list.length - 1}
                  />
                ))}
              </View>
            )}
          </>
        ) : null}

        {showPrayers && prayers.length > 0 ? (
          <>
            <SectionTitle title="My prayers" />
            {prayers.map((p) => (
              <Pressable
                key={p.id}
                onPress={() => router.push("/library/prayers")}
                accessibilityRole="button"
                className="flex-row items-center gap-sm rounded-md bg-bg-card px-md py-3 active:opacity-80"
              >
                <HandHeartIcon size={22} color={prayerOrange} />
                <Text className="flex-1 font-sans-semibold text-label-m text-text-primary">
                  {p.text}
                </Text>
                {p.verses[0] ? (
                  <View className="rounded-full bg-chip-blue-bg px-sm py-1">
                    <Text className="font-sans-semibold text-caption text-chip-blue-text">
                      {p.verses[0].ref}
                    </Text>
                  </View>
                ) : null}
              </Pressable>
            ))}
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}

// section title
function SectionTitle({ title }: { title: string }) {
  return (
    <Text className="font-sans-semibold text-overline uppercase text-text-secondary">
      {title}
    </Text>
  );
}

// filter pill
function Pill({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      className={`rounded-full px-3 py-2 ${selected ? "bg-brand-ink" : "border-[1.5px] border-border-default bg-bg-card"}`}
    >
      <Text
        className={`font-sans-semibold text-[13px] ${selected ? "text-text-on-dark" : "text-text-primary"}`}
      >
        {label}
      </Text>
    </Pressable>
  );
}

// verse search result
function VerseResult({
  match,
  query,
  last,
}: {
  match: VerseMatch;
  query: string;
  last: boolean;
}) {
  const start = match.text.toLowerCase().indexOf(query);
  const before = match.text.slice(0, start);
  const found = match.text.slice(start, start + query.length);
  const after = match.text.slice(start + query.length);

  return (
    <Pressable
      onPress={() =>
        router.push({
          pathname: "/bible/[book]/[chapter]",
          params: {
            book: match.book,
            chapter: match.chapter,
            verse: match.verse,
          },
        })
      }
      accessibilityRole="button"
      className={`gap-0.5 py-sm active:opacity-70 ${last ? "" : "border-b border-border-default"}`}
    >
      <Text className="font-sans-semibold text-[13px] text-track-bible">
        {verseName(match)}
      </Text>
      <Text className="font-sans text-[13px] leading-[20px] text-text-primary">
        {before}
        <Text className="font-sans-bold">{found}</Text>
        {after}
      </Text>
    </Pressable>
  );
}
