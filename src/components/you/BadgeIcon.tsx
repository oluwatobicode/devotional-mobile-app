import { BookIcon } from "@solar-icons/react-native/linear/book";
import { CrownIcon } from "@solar-icons/react-native/linear/crown";
import { CupStarIcon } from "@solar-icons/react-native/linear/cup-star";
import { FireIcon } from "@solar-icons/react-native/linear/fire";
import { HandHeartIcon } from "@solar-icons/react-native/linear/hand-heart";
import { LockIcon } from "@solar-icons/react-native/linear/lock";
import { MedalRibbonIcon } from "@solar-icons/react-native/linear/medal-ribbon";
import { NotebookIcon } from "@solar-icons/react-native/linear/notebook";
import { StopwatchIcon } from "@solar-icons/react-native/linear/stopwatch";
import { View } from "react-native";

import { useThemeColor } from "@/hooks/useThemeColor";
import type { Badge } from "./stats";

const icons = {
  book: BookIcon,
  fire: FireIcon,
  timer: StopwatchIcon,
  notebook: NotebookIcon,
  hand: HandHeartIcon,
  crown: CrownIcon,
  medal: MedalRibbonIcon,
  trophy: CupStarIcon,
};

// Full class names so Tailwind can find them.
const tones = {
  blue: { bg: "bg-chip-blue-bg", ink: "chip-blue-text" },
  orange: { bg: "bg-chip-orange-bg", ink: "chip-orange-text" },
  purple: { bg: "bg-chip-purple-bg", ink: "chip-purple-text" },
  green: { bg: "bg-chip-green-bg", ink: "chip-green-text" },
} as const;

type BadgeIconProps = {
  badge: Badge;
  /** "tile" = rounded square (You row), "circle" = 52px circle (All badges). */
  shape: "tile" | "circle";
  /** Background for a locked badge. */
  lockedBg?: string;
};

/** The coloured icon of a badge, or a padlock while it is locked. */
export function BadgeIcon({ badge, shape, lockedBg = "bg-bg-muted" }: BadgeIconProps) {
  const tone = tones[badge.tone];
  const ink = useThemeColor(tone.ink);
  const grey = useThemeColor("text-secondary");
  const Icon = badge.earned ? icons[badge.icon] : LockIcon;

  const box = shape === "tile" ? "flex-1 rounded-[16px] py-3" : "size-[52px] rounded-full";

  return (
    <View className={`items-center justify-center ${box} ${badge.earned ? tone.bg : lockedBg}`}>
      <Icon size={26} color={badge.earned ? ink : grey} />
    </View>
  );
}
