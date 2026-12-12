import { CheckCircleIcon } from "@solar-icons/react-native/bold/check-circle";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { useThemeColor } from "@/hooks/useThemeColor";
import { type Sermon, sermonHref, sermonLength } from "@/lib/sermons";
import { hasNote, useSermons } from "@/stores/sermons";

import { SermonThumb } from "./SermonThumb";

type SermonCardProps = {
  sermon: Sermon;
  /** Shown before the title, e.g. "Part 2". */
  prefix?: string;
  /** "status" (Library, Figma 4.1): green "Done" line once watched.
   *  "progress" (Series, Figma 4.2): time left + a thin bar, and a tick on the right once watched. */
  variant?: "status" | "progress";
};

/** A sermon in a list: thumbnail, title and one line of detail. Opens the sermon. */
export function SermonCard({ sermon, prefix, variant = "status" }: SermonCardProps) {
  const watched = useSermons((s) => !!s.watched[sermon.id]);
  const noted = useSermons((s) => hasNote(s.notes[sermon.id]));
  const position = useSermons((s) => s.positions[sermon.id] ?? 0);
  const green = useThemeColor("brand-green");

  const title = prefix ? `${prefix} · ${sermon.title}` : sermon.title;
  const length = sermonLength(sermon.duration);
  // Only count it as "started" after a minute, and not once it is basically finished.
  const started = !watched && position > 60 && position < sermon.duration - 60;
  const minutesLeft = Math.ceil((sermon.duration - position) / 60);

  return (
    <Pressable
      onPress={() => router.push(sermonHref(sermon.id))}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${length}${watched ? ", watched" : ""}`}
      className="flex-row items-center gap-3 rounded-md bg-bg-card p-sm active:opacity-80"
    >
      <SermonThumb id={sermon.id} width={variant === "status" ? 80 : 72} height={variant === "status" ? 50 : 52} />

      <View className="flex-1 gap-[3px]">
        <Text numberOfLines={2} className="font-sans-semibold text-label-m text-text-primary">
          {title}
        </Text>

        {variant === "status" && watched ? (
          <View className="flex-row items-center gap-1">
            <CheckCircleIcon size={14} color={green} />
            <Text className="font-sans-semibold text-caption tracking-[0.72px] text-brand-green">
              {noted ? "Done · notes saved" : "Done"}
            </Text>
          </View>
        ) : (
          <Text numberOfLines={1} className="font-sans text-caption text-text-secondary">
            {variant === "status"
              ? [sermon.preacher, length].filter(Boolean).join(" · ")
              : started
                ? `${length} · ${minutesLeft} min left`
                : length}
          </Text>
        )}

        {variant === "progress" && started ? (
          <View className="h-1 w-[200px] max-w-full overflow-hidden rounded-[2px] bg-border-default">
            <View
              className="h-full rounded-[2px] bg-track-sermon"
              style={{ width: `${(position / sermon.duration) * 100}%` }}
            />
          </View>
        ) : null}
      </View>

      {variant === "progress" && watched ? <CheckCircleIcon size={20} color={green} /> : null}
    </Pressable>
  );
}
