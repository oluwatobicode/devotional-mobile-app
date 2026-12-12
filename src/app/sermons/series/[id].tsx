import { ShareIcon } from "@solar-icons/react-native/linear/share";
import { Image } from "expo-image";
import { useLocalSearchParams } from "expo-router";
import { Pressable, Share, Text, View } from "react-native";

import { CenterHeader } from "@/components/CenterHeader";
import { ScreenView } from "@/components/Screen";
import { SermonCard } from "@/components/sermons/SermonCard";
import { useThemeColor } from "@/hooks/useThemeColor";
import { getCollection, PLAYLIST_URL, thumbnailUrl } from "@/lib/sermons";
import { useSermons } from "@/stores/sermons";

const HEADER_TITLE = { series: "Series", topic: "Topic", all: "Sermons" } as const;

// Figma 4.2 · Sermon series. Also lists one topic (/sermons/series/topic-faith) or every sermon (/sermons/series/all).
export default function SermonSeriesScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const collection = getCollection(id);
  const watched = useSermons((s) => s.watched);
  const ink = useThemeColor("text-primary");

  if (!collection) {
    return (
      <ScreenView>
        <CenterHeader title="Series" tone="soft" />
        <Text className="pt-10 text-center font-sans text-body-m text-text-secondary">This series could not be found.</Text>
      </ScreenView>
    );
  }

  const { kind, title, overline, subtitle, sermons } = collection;
  const done = sermons.filter((s) => watched[s.id]).length;

  const share = () => Share.share({ message: `${title} · sermons from Emmanuel Iren Live\n${PLAYLIST_URL}` });

  return (
    <ScreenView>
      <CenterHeader
        title={HEADER_TITLE[kind]}
        tone="soft"
        right={
          <Pressable onPress={share} hitSlop={12} accessibilityRole="button" accessibilityLabel="Share">
            <ShareIcon size={22} color={ink} />
          </Pressable>
        }
      />

      {/* Cover: the first sermon's thumbnail, darkened so the white text is readable. */}
      <View className="h-[170px] justify-end gap-xs overflow-hidden rounded-lg bg-media-thumbnail p-5">
        <Image
          source={thumbnailUrl(sermons[0].id)}
          style={{ position: "absolute", inset: 0 }}
          contentFit="cover"
          accessible={false}
        />
        <View className="absolute inset-0 bg-alpha-ink-70" />
        <Text className="font-sans-semibold text-overline uppercase text-alpha-white-85">{overline}</Text>
        <Text
          accessibilityRole="header"
          numberOfLines={2}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
          className="font-display text-display-l text-text-on-dark"
        >
          {title}
        </Text>
        <Text className="font-sans-semibold text-[13px] text-alpha-white-85">{subtitle}</Text>
      </View>

      <View className="flex-row items-center gap-sm">
        <View className="h-1.5 flex-1 overflow-hidden rounded-[3px] bg-border-default">
          <View className="h-full rounded-[3px] bg-track-sermon" style={{ width: `${(done / sermons.length) * 100}%` }} />
        </View>
        <Text className="font-sans-semibold text-caption text-text-secondary">
          {done} of {sermons.length} watched
        </Text>
      </View>

      {sermons.map((s, i) => (
        <SermonCard key={s.id} sermon={s} variant="progress" prefix={kind === "series" ? `Part ${i + 1}` : undefined} />
      ))}
    </ScreenView>
  );
}
