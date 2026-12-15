import { ClockCircleIcon } from "@solar-icons/react-native/linear/clock-circle";
import { UserIcon } from "@solar-icons/react-native/linear/user";
import { CheckCircleIcon } from "@solar-icons/react-native/bold/check-circle";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Linking, Text, useWindowDimensions, View } from "react-native";
import YoutubePlayer, { type YoutubeIframeRef } from "react-native-youtube-iframe";

import { CenterHeader } from "@/components/CenterHeader";
import { ScreenView } from "@/components/Screen";
import { NotesCard } from "@/components/sermons/NotesCard";
import { PlayerControls } from "@/components/sermons/PlayerControls";
import { SermonsError } from "@/components/sermons/SermonsError";
import { TextLink } from "@/components/TextLink";
import { TOPIC_STYLE } from "@/components/sermons/TopicTile";
import { useCompleteTask } from "@/hooks/useCompleteTask";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useSermonList } from "@/hooks/sermons/useSermonList";
import { getSermon, neighbours, notesHref, sermonHref, sermonLength, topicLabel, youtubeUrl } from "@/lib/sermons";
import { useSermons } from "@/stores/sermons";

const SIDE_PADDING = 24;

// sermon detail page
export default function SermonDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { sermons } = useSermonList();
  const sermon = getSermon(sermons, id);

  if (!sermon) {
    return (
      <ScreenView>
        <CenterHeader title="Sermon" tone="soft" />
        <SermonsError onRetry={() => router.back()} />
      </ScreenView>
    );
  }
  return <SermonDetail key={sermon.id} id={sermon.id} />;
}

// sermon detail content
function SermonDetail({ id }: { id: string }) {
  const { sermons } = useSermonList();
  const sermon = getSermon(sermons, id)!;
  const { previous, next } = neighbours(sermons, sermon);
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

  const [start] = useState(() => {
    const saved = useSermons.getState().positions[id] ?? 0;
    return saved < sermon.duration - 60 ? saved : 0;
  });
  const [current, setCurrent] = useState(start);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const player = useRef<YoutubeIframeRef>(null);

  useEffect(() => {
    open(id);
  }, [id, open]);

  useEffect(() => {
    if (!playing || !ready) return;
    let ticks = 0;
    const timer = setInterval(async () => {
      const seconds = await player.current?.getCurrentTime().catch(() => undefined);
      if (seconds === undefined) return;
      setCurrent(seconds);
      ticks += 1;
      if (ticks % 5 === 0) savePosition(id, seconds);
    }, 1000);
    return () => clearInterval(timer);
  }, [playing, ready, id, savePosition]);

  // mark the sermon watched
  const finish = () => {
    markWatched(id);
    if (completeTask("sermons")) router.push("/full-day");
  };

  // handle player state changes
  const onChangeState = (state: string) => {
    if (state === "playing") setPlaying(true);
    if (state === "paused" || state === "ended") {
      setPlaying(false);
      if (ready) player.current?.getCurrentTime().then((seconds) => savePosition(id, seconds)).catch(() => {});
    }
    if (state === "ended") {
      setCurrent(sermon.duration);
      finish();
    }
  };

  // reload the player
  const retry = () => {
    setFailed(false);
    setReady(false);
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
              onReady={() => setReady(true)}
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

          <Text className="text-center font-sans text-caption text-text-secondary">
            Prefer YouTube?{" "}
            <TextLink onPress={() => Linking.openURL(youtubeUrl(id))}>Open in YouTube</TextLink>
          </Text>

          <NotesCard sermonId={id} />
        </>
      )}
    </ScreenView>
  );
}
