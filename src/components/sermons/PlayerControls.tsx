import { PauseIcon } from "@solar-icons/react-native/bold/pause";
import { PlayIcon } from "@solar-icons/react-native/bold/play";
import { SkipNextIcon } from "@solar-icons/react-native/linear/skip-next";
import { SkipPreviousIcon } from "@solar-icons/react-native/linear/skip-previous";
import { Pressable, Text, View } from "react-native";

import { useThemeColor } from "@/hooks/useThemeColor";
import { formatClock } from "@/lib/duration";

type PlayerControlsProps = {
  current: number;
  duration: number;
  playing: boolean;
  onTogglePlay: () => void;
  /** Leave out when there is no previous / next sermon: the button greys out. */
  onPrevious?: () => void;
  onNext?: () => void;
};

/** Figma 2.9 "Sticky player controls": time · previous · play/pause · next · length. */
export function PlayerControls({ current, duration, playing, onTogglePlay, onPrevious, onNext }: PlayerControlsProps) {
  const ink = useThemeColor("text-primary");
  const white = useThemeColor("text-on-dark");

  return (
    <View className="h-[58px] flex-row items-center justify-between rounded-md bg-bg-card px-lg">
      <Text className="w-14 font-sans-semibold text-caption text-text-secondary">{formatClock(Math.floor(current))}</Text>
      <Pressable
        onPress={onPrevious}
        disabled={!onPrevious}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel="Previous sermon"
        className={onPrevious ? "active:opacity-60" : "opacity-30"}
      >
        <SkipPreviousIcon size={26} color={ink} />
      </Pressable>
      <Pressable
        onPress={onTogglePlay}
        accessibilityRole="button"
        accessibilityLabel={playing ? "Pause" : "Play"}
        className="size-11 items-center justify-center rounded-full bg-track-sermon active:opacity-80"
      >
        {playing ? <PauseIcon size={20} color={white} /> : <PlayIcon size={20} color={white} />}
      </Pressable>
      <Pressable
        onPress={onNext}
        disabled={!onNext}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel="Next sermon"
        className={onNext ? "active:opacity-60" : "opacity-30"}
      >
        <SkipNextIcon size={26} color={ink} />
      </Pressable>
      <Text className="w-14 text-right font-sans-semibold text-caption text-text-secondary">{formatClock(duration)}</Text>
    </View>
  );
}
