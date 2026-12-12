import type { HighlightColor } from "@/lib/bible";

/**
 * Class names for each highlight colour. They are written out in full (not built
 * with `bg-${color}`) because Tailwind only creates classes it can find in the code.
 */
export const HIGHLIGHT_STYLE: Record<HighlightColor, { bg: string; number: string; label: string }> = {
  "tint-prayer": { bg: "bg-tint-prayer", number: "text-chip-orange-text", label: "Orange" },
  "tint-green": { bg: "bg-tint-green", number: "text-chip-green-text", label: "Green" },
  "tint-bible": { bg: "bg-tint-bible", number: "text-chip-blue-text", label: "Blue" },
  "tint-sermon": { bg: "bg-tint-sermon", number: "text-chip-purple-text", label: "Purple" },
};
