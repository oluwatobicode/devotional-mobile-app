import { AltArrowRightIcon } from "@solar-icons/react-native/linear/alt-arrow-right";
import { PlayIcon } from "@solar-icons/react-native/bold/play";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

import { LibraryHeader } from "@/components/bible/LibraryHeader";
import { Lamb } from "@/components/Lamb";
import { SearchField } from "@/components/sermons/SearchField";
import { SermonCard } from "@/components/sermons/SermonCard";
import { TopicTile } from "@/components/sermons/TopicTile";
import { TabScreen } from "@/components/TabScreen";
import { useThemeColor } from "@/hooks/useThemeColor";
import {
  collectionHref,
  getSermon,
  searchSermons,
  SERIES,
  SERMONS,
  sermonHref,
  sermonLength,
  thumbnailUrl,
  todaysSermon,
  TOPICS,
} from "@/lib/sermons";
import { useSermons } from "@/stores/sermons";

// Figma 4.1 · Library · Sermons
export default function LibrarySermonsScreen() {
  const [query, setQuery] = useState("");
  const results = searchSermons(query);

  return (
    <TabScreen>
      <LibraryHeader active="sermons" />
      <SearchField value={query} onChangeText={setQuery} />

      {query.trim() ? (
        <>
          <SectionTitle>
            {results.length} {results.length === 1 ? "result" : "results"}
          </SectionTitle>
          {results.map((s) => (
            <SermonCard key={s.id} sermon={s} />
          ))}
        </>
      ) : (
        <Browse />
      )}
    </TabScreen>
  );
}

/** Everything below the search box when you are not searching. */
function Browse() {
  const recent = useSermons((s) => s.recent);
  const recentSermons = recent.flatMap((id) => getSermon(id) ?? []).slice(0, 3);

  return (
    <>
      <TodayCard />

      <SectionTitle>Topics</SectionTitle>
      {/* Two rows of three tiles. */}
      {[TOPICS.slice(0, 3), TOPICS.slice(3)].map((row, i) => (
        <View key={i} className="flex-row gap-3">
          {row.map((t) => (
            <TopicTile key={t.id} topic={t.id} label={t.label} />
          ))}
        </View>
      ))}

      <SectionTitle>Series</SectionTitle>
      {/* Negative margin lets the row scroll edge to edge, past the screen padding. */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-[22px]" contentContainerClassName="gap-3 px-[22px]">
        {SERIES.map((series) => (
          <Pressable
            key={series.id}
            onPress={() => router.push(collectionHref(series.id))}
            accessibilityRole="button"
            accessibilityLabel={`${series.title}, ${series.sermons.length} sermons`}
            className="h-[120px] w-[210px] justify-end overflow-hidden rounded-md bg-media-thumbnail p-md active:opacity-80"
          >
            <Image
              source={thumbnailUrl(series.sermons[0].id)}
              style={{ position: "absolute", inset: 0 }}
              contentFit="cover"
              accessible={false}
            />
            <View className="absolute inset-0 bg-alpha-ink-70" />
            <Text className="font-sans-semibold text-overline uppercase text-alpha-white-85">
              {series.sermons.length} parts
            </Text>
            <Text numberOfLines={2} className="font-display-bold text-heading-s text-text-on-dark">
              {series.title}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {recentSermons.length > 0 ? (
        <>
          <SectionTitle>Recently watched</SectionTitle>
          {recentSermons.map((s) => (
            <SermonCard key={s.id} sermon={s} />
          ))}
        </>
      ) : null}

      <AllSermonsLink />
    </>
  );
}

/** Purple card for today's sermon, like "Continue reading" on the Bible tab. */
function TodayCard() {
  const sermon = todaysSermon();
  const watched = useSermons((s) => !!s.watched[sermon.id]);
  const purple = useThemeColor("track-sermon");

  return (
    <Pressable
      onPress={() => router.push(sermonHref(sermon.id))}
      accessibilityRole="button"
      accessibilityLabel={`Today's sermon: ${sermon.title}`}
      className="flex-row items-center gap-2 rounded-lg bg-track-sermon py-lg pl-5 pr-lg active:opacity-90"
    >
      <View className="flex-1 items-start gap-xs">
        <Text className="font-sans text-caption text-text-on-fill">{"Today's sermon"}</Text>
        <Text numberOfLines={2} className="font-display-bold text-heading-m text-text-on-fill">
          {sermon.title}
        </Text>
        <Text className="font-sans text-caption text-text-on-fill">
          {[sermon.preacher, sermonLength(sermon.duration)].filter(Boolean).join(" · ")}
        </Text>
        <View className="mt-1 flex-row items-center gap-xs rounded-full bg-bg-card py-2 pl-3 pr-md">
          <PlayIcon size={14} color={purple} />
          <Text className="font-sans-semibold text-[13px] text-track-sermon">{watched ? "Watch again" : "Watch"}</Text>
        </View>
      </View>
      <Lamb pose="hello" height={100} decorative />
    </Pressable>
  );
}

function AllSermonsLink() {
  const secondary = useThemeColor("text-secondary");
  return (
    <Pressable
      onPress={() => router.push(collectionHref("all"))}
      accessibilityRole="button"
      className="flex-row items-center justify-between rounded-md bg-bg-card p-4 active:opacity-80"
    >
      <View className="gap-0.5">
        <Text className="font-sans-bold text-heading-s text-text-primary">All sermons</Text>
        <Text className="font-sans text-caption text-text-secondary">{SERMONS.length} sermons · newest first</Text>
      </View>
      <AltArrowRightIcon size={20} color={secondary} />
    </Pressable>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <Text className="mt-1 font-sans-semibold text-overline uppercase text-text-secondary">{children}</Text>;
}
