import { FireIcon } from "@solar-icons/react-native/linear/fire";
import { Book2Icon } from "@solar-icons/react-native/linear/book-2";
import { HandHeartIcon } from "@solar-icons/react-native/linear/hand-heart";
import { PlayCircleIcon } from "@solar-icons/react-native/linear/play-circle";
import { Pressable, Text, View } from "react-native";

import { LambSays } from "@/components/LambSays";
import { Notice } from "@/components/circles/Notice";
import type { TrackId } from "@/data/types";
import { useThemeColor } from "@/hooks/useThemeColor";

const icons = { bible: Book2Icon, prayer: HandHeartIcon, sermons: PlayCircleIcon };
const iconColors = { bible: "track-bible", prayer: "text-warn", sermons: "track-sermon" } as const;
const tints = { bible: "bg-tint-bible", prayer: "bg-tint-prayer", sermons: "bg-tint-sermon" };

export type FirstDayTask = { track: TrackId; title: string; detail: string; onPress: () => void };

/** Grey "Day 1" pill in the Today header, where the streak pill usually is. */
export function DayOnePill() {
  const secondary = useThemeColor("text-secondary");

  return (
    <View
      accessible
      accessibilityLabel="Day 1, no streak yet"
      className="flex-row items-center gap-xs rounded-full bg-bg-muted px-3 py-2"
    >
      <FireIcon size={18} color={secondary} />
      <Text className="font-sans-semibold text-[14px] text-text-secondary">Day 1</Text>
    </View>
  );
}

/**
 * Figma 11.1 · Day 1 (empty Today): the middle of Today before anything was ever done.
 * Lamb says hi, then the plan as simple cards with an empty tick circle.
 */
export function FirstDay({ tasks }: { tasks: FirstDayTask[] }) {
  return (
    <>
      <LambSays pose="hello">{"Hi! Today's your first day. Let's start small."}</LambSays>

      <View className="gap-xs">
        <Text accessibilityRole="header" className="font-display text-[26px] leading-[28px] text-text-primary">
          Your first day!
        </Text>
        <Text className="font-sans text-body-m text-text-secondary">
          No streak yet. Finish one thing today and Lamb starts counting.
        </Text>
      </View>

      <View className="gap-[10px]">
        {tasks.map((task) => (
          <FirstDayCard key={task.track} task={task} />
        ))}
      </View>

      <Notice>{"You get 2 grace days a month, so one missed day won't break your streak."}</Notice>
    </>
  );
}

function FirstDayCard({ task }: { task: FirstDayTask }) {
  const Icon = icons[task.track];
  const iconColor = useThemeColor(iconColors[task.track]);

  return (
    <Pressable
      onPress={task.onPress}
      accessibilityRole="button"
      accessibilityLabel={`${task.title}. ${task.detail}`}
      className="min-h-[70px] flex-row items-center gap-md rounded-md border-[1.5px] border-border-default bg-bg-card px-[14px] active:opacity-80"
    >
      <View className={`size-[42px] items-center justify-center rounded-sm ${tints[task.track]}`}>
        <Icon size={22} color={iconColor} />
      </View>
      <View className="flex-1 gap-0.5">
        <Text className="font-sans-semibold text-[16px] text-text-primary">{task.title}</Text>
        <Text className="font-sans text-caption text-text-secondary">{task.detail}</Text>
      </View>
      {/* Empty tick circle: nothing done yet. */}
      <View className="size-6 rounded-full border-[1.5px] border-border-default" />
    </Pressable>
  );
}
