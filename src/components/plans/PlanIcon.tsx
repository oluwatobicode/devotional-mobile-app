import { FireIcon } from "@solar-icons/react-native/bold/fire";
import { BookIcon } from "@solar-icons/react-native/linear/book";
import { HeartIcon } from "@solar-icons/react-native/linear/heart";
import { LeafIcon } from "@solar-icons/react-native/linear/leaf";
import { StarIcon } from "@solar-icons/react-native/linear/star";

import type { PlanIconName, PlanTone } from "@/lib/plans";

const ICONS: Record<PlanIconName, React.ComponentType<{ size?: number; color?: string }>> = {
  book: BookIcon,
  leaf: LeafIcon,
  star: StarIcon,
  heart: HeartIcon,
  // Figma uses the filled flame here ("icon/fireB").
  fire: FireIcon,
};

/** The icon for a plan (Figma 3.12, "Icon box"). */
export function PlanIcon({ name, size = 23, color }: { name: PlanIconName; size?: number; color: string }) {
  const Icon = ICONS[name];
  return <Icon size={size} color={color} />;
}

/** Chip colours per tone. Written out in full so NativeWind can find the class names. */
export const TONE_STYLE = {
  green: { bg: "bg-chip-green-bg", text: "text-chip-green-text", token: "chip-green-text" },
  blue: { bg: "bg-chip-blue-bg", text: "text-chip-blue-text", token: "chip-blue-text" },
  purple: { bg: "bg-chip-purple-bg", text: "text-chip-purple-text", token: "chip-purple-text" },
  orange: { bg: "bg-chip-orange-bg", text: "text-chip-orange-text", token: "chip-orange-text" },
} as const satisfies Record<PlanTone, { bg: string; text: string; token: string }>;
