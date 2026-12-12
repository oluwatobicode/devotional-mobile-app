import { CheckCircleIcon } from "@solar-icons/react-native/bold/check-circle";
import { AltArrowRightIcon } from "@solar-icons/react-native/linear/alt-arrow-right";
import { Book2Icon } from "@solar-icons/react-native/linear/book-2";
import { HandHeartIcon } from "@solar-icons/react-native/linear/hand-heart";
import { PlayCircleIcon } from "@solar-icons/react-native/linear/play-circle";
import { StopwatchIcon } from "@solar-icons/react-native/linear/stopwatch";
import { Pressable, Text, View } from "react-native";

import type { TrackId } from "@/data/types";
import { useThemeColor } from "@/hooks/useThemeColor";

export type TaskStatus = "done" | "up-next" | "todo" | "optional";

const icons = { bible: Book2Icon, prayer: HandHeartIcon, sermons: PlayCircleIcon };
const iconColors = { bible: "track-bible", prayer: "text-warn", sermons: "track-sermon" } as const;
const tints = { bible: "bg-tint-bible", prayer: "bg-tint-prayer", sermons: "bg-tint-sermon" };

const cards: Record<TaskStatus, string> = {
  done: "bg-bg-muted",
  "up-next": "bg-bg-card border-2 border-text-primary",
  todo: "bg-bg-card border-[1.5px] border-border-default",
  optional: "border-[1.5px] border-dashed border-border-default",
};

const statusText: Record<TaskStatus, { label: string; className: string }> = {
  done: { label: "Done", className: "text-chip-green-text" },
  "up-next": { label: "Up next", className: "text-text-warn" },
  todo: { label: "Later today", className: "text-text-secondary" },
  optional: { label: "Optional · not in your plan", className: "text-text-secondary" },
};

type TaskCardProps = {
  track: TrackId;
  title: string;
  status: TaskStatus;
  /** Shown on the right, e.g. "15 min". */
  meta?: string;
  onPress: () => void;
};

/** One task in today's plan (Figma "Track card": Done, Up next, Optional). */
export function TaskCard({ track, title, status, meta, onPress }: TaskCardProps) {
  const Icon = icons[track];
  const iconColor = useThemeColor(iconColors[track]);
  const ink = useThemeColor("text-primary");
  const secondary = useThemeColor("text-secondary");
  const green = useThemeColor("brand-green-fill");
  const isDone = status === "done";

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${statusText[status].label}`}
      className={`min-h-[70px] flex-row items-center gap-md rounded-md px-[14px] py-[14px] active:opacity-80 ${cards[status]}`}
    >
      <View
        className={`size-[42px] items-center justify-center rounded-sm ${
          isDone ? "bg-bg-card" : tints[track]
        }`}
      >
        <Icon size={22} color={iconColor} />
      </View>

      <View className="flex-1 gap-0.5">
        <Text
          className={`font-sans-semibold text-[16px] ${
            isDone ? "text-text-secondary line-through" : "text-text-primary"
          }`}
        >
          {title}
        </Text>
        <Text
          className={`font-sans-semibold text-[12px] leading-[16px] ${
            status === "optional" ? "font-sans tracking-normal" : "tracking-[0.72px]"
          } ${statusText[status].className}`}
        >
          {statusText[status].label}
        </Text>
      </View>

      {isDone ? <CheckCircleIcon size={26} color={green} /> : null}
      {!isDone && meta ? (
        <View className="flex-row items-center gap-1">
          <StopwatchIcon size={16} color={ink} />
          <Text className="font-sans text-caption text-text-primary">{meta}</Text>
        </View>
      ) : null}
      {status === "optional" ? <AltArrowRightIcon size={18} color={secondary} /> : null}
    </Pressable>
  );
}
