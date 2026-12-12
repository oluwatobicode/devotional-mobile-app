import { ClockCircleIcon } from "@solar-icons/react-native/linear/clock-circle";
import { PlayIcon } from "@solar-icons/react-native/bold/play";
import { UserIcon } from "@solar-icons/react-native/linear/user";
import { CheckCircleIcon } from "@solar-icons/react-native/bold/check-circle";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Linking, Pressable, Text, useWindowDimensions, View } from "react-native";
import YoutubePlayer, { type YoutubeIframeRef } from "react-native-youtube-iframe";

import { CenterHeader } from "@/components/CenterHeader";
import { ScreenView } from "@/components/Screen";
import { NotesCard } from "@/components/sermons/NotesCard";
import { PlayerControls } from "@/components/sermons/PlayerControls";
import { SermonsError } from "@/components/sermons/SermonsError";
import { TOPIC_STYLE } from "@/components/sermons/TopicTile";
import { useCompleteTask } from "@/hooks/useCompleteTask";
import { useThemeColor } from "@/hooks/useThemeColor";
import { getSermon, neighbours, notesHref, sermonHref, sermonLength, topicLabel, youtubeUrl } from "@/lib/sermons";
import { useSermons } from "@/stores/sermons";

// ScreenView has 24px padding on each side.
const SIDE_PADDING = 24;

// Figma 2.9 · Sermon detail
export default function SermonDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const sermon = getSermon(id);

  if (!sermon) {
    return (
      <ScreenView>
        <CenterHeader title="Sermon" tone="soft" />
        <SermonsError onRetry={() => router.back()} />
      </ScreenView>
    );
  }
  // `key` gives each sermon a fresh screen state when previous / next swaps the id.
  return <SermonDetail key={sermon.id} id={sermon.id} />;
}

function SermonDetail({ id }: { id: string }) {
  const sermon = getSermon(id)!;
  const { previous, next } = neighbours(sermon);
  const { width } = useWindowDimensions();
  const playerWidth = width - SIDE_PADDING * 2;
  const playerHeight = Math.round((playerWidth * 9) / 16);

  const watched = useSermons((s) => !!s.watched[id]);
  const open = useSermons((s) => s.open);
  const savePosition = useSermons((s) => s.savePosition);
  const markWatched = useSermons((s) => s.markWatched);
  const completeTask = useCompleteTask();
  const sermonColor = useThemeColor("track-sermon");
  const chipInk = useThemeColor("chip-purple-text");
  const secondary = useThemeColor("text-secondary");
  const green = useThemeColor("brand-green");

  // Where to start: the saved position, unless the sermon was (nearly) finished last time.
  const [start] = useState(() => {
    const saved = useSermons.getState().positions[id] ?? 0;
    return saved < sermon.duration - 60 ? saved : 0;
  });
  const [current, setCurrent] = useState(start);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  // Bumping this remounts the player, which is how "Try again" reloads it.
  const [attempt, setAttempt] = useState(0);
  const player = useRef<YoutubeIframeRef>(null);

  // Remember that this sermon was opened, for "Recently watched" in the Library.
  useEffect(() => {
    open(id);
  }, [id, open]);

  // While playing, read the time once a second for the clock, and save it every 5 seconds.
  useEffect(() => {
    if (!playing) return;
    let ticks = 0;
    const timer = setInterval(async () => {
      const seconds = (await player.current?.getCurrentTime()) ?? 0;
      setCurrent(seconds);
      ticks += 1;
      if (ticks % 5 === 0) savePosition(id, seconds);
    }, 1000);
    return () => clearInterval(timer);
  }, [playing, id, savePosition]);

  /** Mark the sermon watched and tick off today's sermon task. Shows Full day! if that was the last task. */
  const finish = () => {
    markWatched(id);
    if (completeTask("sermons")) router.push("/full-day");
  };

  const onChangeState = (state: string) => {
    if (state === "playing") setPlaying(true);
    if (state === "paused" || state === "ended") {
      setPlaying(false);
      player.current?.getCurrentTime().then((seconds) => savePosition(id, seconds));
    }
    if (state === "ended") {
      setCurrent(sermon.duration);
      finish();
    }
  };

  const retry = () => {
    setFailed(false);
    setAttempt((n) => n + 1);
  };

  const topic = topicLabel(sermon.topic);
  const TopicIcon = sermon.topic ? TOPIC_STYLE[sermon.topic].Icon : null;

  return (
    <ScreenView>
      <CenterHeader title={topic ?? "Sermon"} tone="soft" />

      {failed ? (
        <SermonsError onRetry={retry} onSeeNotes={() => router.push(notesHref(id))} />
      ) : (
        <>
          {/* Player with the purple offset shadow from the design. */}
          <View
            className="mt-2 overflow-hidden rounded-[22px] bg-media-thumbnail"
            style={{ height: playerHeight, boxShadow: `4px 5px 0px 0px ${sermonColor}` }}
          >
            <YoutubePlayer
              key={attempt}
              ref={player}
              videoId={id}
              width={playerWidth}
              height={playerHeight}
              play={playing}
              initialPlayerParams={{ start, rel: false }}
              onChangeState={onChangeState}
              onError={() => setFailed(true)}
            />
          </View>

          <PlayerControls
            current={current}
            duration={sermon.duration}
            playing={playing}
            onTogglePlay={() => setPlaying((p) => !p)}
            onPrevious={previous ? () => router.replace(sermonHref(previous.id)) : undefined}
            onNext={next ? () => router.replace(sermonHref(next.id)) : undefined}
          />

          <View className="gap-sm pt-1">
            <View className="flex-row gap-2">
              {topic && TopicIcon ? (
                <View className="flex-row items-center gap-1 self-start rounded-sm bg-tint-sermon px-sm py-1">
                  <TopicIcon size={14} color={chipInk} />
                  <Text className="font-sans-semibold text-caption text-chip-purple-text">{topic}</Text>
                </View>
              ) : null}
              {watched ? (
                <View className="flex-row items-center gap-1 self-start rounded-sm bg-chip-green-bg px-sm py-1">
                  <CheckCircleIcon size={14} color={green} />
                  <Text className="font-sans-semibold text-caption text-chip-green-text">Watched</Text>
                </View>
              ) : null}
            </View>

            <Text accessibilityRole="header" className="font-display text-[28px] leading-[31px] text-text-primary">
              {sermon.title}
            </Text>

            <View className="flex-row flex-wrap items-center gap-1.5">
              {sermon.preacher ? (
                <>
                  <UserIcon size={16} color={secondary} />
                  <Text className="font-sans text-[13px] text-text-secondary">{sermon.preacher} ·</Text>
                </>
              ) : null}
              <ClockCircleIcon size={16} color={secondary} />
              <Text className="font-sans text-[13px] text-text-secondary">{sermonLength(sermon.duration)}</Text>
            </View>
          </View>

          {/* Plays here in the app; this button is for people who prefer the YouTube app. */}
          <Pressable
            onPress={() => Linking.openURL(youtubeUrl(id))}
            accessibilityRole="button"
            className="h-[60px] flex-row items-center justify-center gap-sm rounded-full bg-track-sermon active:opacity-80"
          >
            <PlayIcon size={22} color="#ffffff" />
            <Text className="font-sans-semibold text-[17px] text-text-on-dark">Watch on YouTube</Text>
          </Pressable>
          <Text className="-mt-1 text-center font-sans text-caption text-text-secondary">
            Watch here or on YouTube. Come back to add your notes.
          </Text>

          <NotesCard sermonId={id} />
        </>
      )}
    </ScreenView>
  );
}
