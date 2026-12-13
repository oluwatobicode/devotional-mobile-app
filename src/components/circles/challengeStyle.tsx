import { BookIcon } from "@solar-icons/react-native/linear/book";
import { CalendarIcon } from "@solar-icons/react-native/linear/calendar";
import { HandHeartIcon } from "@solar-icons/react-native/linear/hand-heart";
import { LightbulbIcon } from "@solar-icons/react-native/linear/lightbulb";
import { MusicNoteIcon } from "@solar-icons/react-native/linear/music-note";
import { StarIcon } from "@solar-icons/react-native/linear/star";

import type { colors } from "@/theme/colors";

type IconComponent = React.ComponentType<{ size?: number; color?: string }>;
type Token = keyof typeof colors;

/** Icon names used in circles.json → Solar icons. */
export const CHALLENGE_ICONS: Record<string, IconComponent> = {
  "hand-heart": HandHeartIcon,
  book: BookIcon,
  music: MusicNoteIcon,
  calendar: CalendarIcon,
  star: StarIcon,
  lightbulb: LightbulbIcon,
};

/** Colours per challenge: the soft box on lists (7.2) and the bold tile on Challenges (6.5). */
export const CHALLENGE_COLORS: Record<string, { box: string; icon: Token; tile: string; tileText: string }> = {
  prayer: { box: "bg-chip-orange-bg", icon: "chip-orange-text", tile: "bg-track-prayer", tileText: "text-text-on-accent" },
  bible: { box: "bg-chip-blue-bg", icon: "chip-blue-text", tile: "bg-track-bible", tileText: "text-text-on-fill" },
  teal: { box: "bg-chip-green-bg", icon: "chip-green-text", tile: "bg-accent-teal", tileText: "text-text-on-accent" },
  sermon: { box: "bg-chip-purple-bg", icon: "chip-purple-text", tile: "bg-track-sermon", tileText: "text-text-on-fill" },
  rose: { box: "bg-chip-purple-bg", icon: "chip-purple-text", tile: "bg-accent-rose", tileText: "text-text-on-fill" },
  moss: { box: "bg-chip-green-bg", icon: "chip-green-text", tile: "bg-accent-moss", tileText: "text-text-on-fill" },
};
