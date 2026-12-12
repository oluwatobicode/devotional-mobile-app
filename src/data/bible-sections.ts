import type { colors } from "@/theme/colors";

export type SectionId =
  | "law"
  | "history"
  | "poetry"
  | "major-prophets"
  | "minor-prophets"
  | "gospels"
  | "acts"
  | "pauls-letters"
  | "other-letters"
  | "revelation";

export type Testament = "old" | "new";

export type Section = {
  id: SectionId;
  name: string;
  testament: Testament;
  /** Tile colour (a theme token). */
  color: keyof typeof colors;
  /** Light tiles (teal, amber, coral) use dark text; the rest use white. */
  darkText: boolean;
};

// Figma 3.2 · Bible · all sections
export const SECTIONS: Section[] = [
  { id: "law", name: "The Law", testament: "old", color: "track-bible", darkText: false },
  { id: "history", name: "History", testament: "old", color: "track-sermon", darkText: false },
  { id: "poetry", name: "Poetry & Wisdom", testament: "old", color: "accent-teal", darkText: true },
  { id: "major-prophets", name: "Major Prophets", testament: "old", color: "accent-rose", darkText: false },
  { id: "minor-prophets", name: "Minor Prophets", testament: "old", color: "track-prayer", darkText: true },
  { id: "gospels", name: "Gospels", testament: "new", color: "accent-coral", darkText: true },
  { id: "acts", name: "Acts", testament: "new", color: "accent-moss", darkText: false },
  { id: "pauls-letters", name: "Paul's Letters", testament: "new", color: "track-bible", darkText: false },
  { id: "other-letters", name: "Other Letters", testament: "new", color: "track-sermon", darkText: false },
  { id: "revelation", name: "Revelation", testament: "new", color: "track-prayer", darkText: true },
];

export const TESTAMENT_NAMES: Record<Testament, string> = {
  old: "Old Testament",
  new: "New Testament",
};
