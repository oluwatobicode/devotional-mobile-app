import { Book2Icon } from "@solar-icons/react-native/linear/book-2";
import { Pressable, Text } from "react-native";

import { useThemeColor } from "@/hooks/useThemeColor";

import { openRef, parseRef } from "./helpers";

type VerseChipProps = {
  reference: string;
  tone?: "blue" | "white";
  linked?: boolean;
};

// pill with a verse reference
export function VerseChip({ reference, tone = "blue", linked = true }: VerseChipProps) {
  const blue = useThemeColor("chip-blue-text");
  const parsed = linked ? parseRef(reference) : undefined;

  return (
    <Pressable
      disabled={!parsed}
      onPress={() => parsed && openRef(parsed)}
      accessibilityRole={parsed ? "link" : undefined}
      accessibilityLabel={parsed ? `Open ${reference}` : reference}
      className={`flex-row items-center gap-1 self-start rounded-full px-sm py-1 active:opacity-70 ${
        tone === "blue" ? "bg-chip-blue-bg" : "bg-bg-card"
      }`}
    >
      <Book2Icon size={14} color={blue} />
      <Text className="font-sans-semibold text-caption text-chip-blue-text">{reference}</Text>
    </Pressable>
  );
}
