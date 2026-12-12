import { CheckCircleIcon } from "@solar-icons/react-native/bold/check-circle";
import { Book2Icon } from "@solar-icons/react-native/linear/book-2";
import { HandHeartIcon } from "@solar-icons/react-native/linear/hand-heart";
import { PlayCircleIcon } from "@solar-icons/react-native/linear/play-circle";
import { Pressable, Text, View } from "react-native";

import type { Track } from "@/data/types";
import { useThemeColor } from "@/hooks/useThemeColor";

// JSON can only store the icon's *name*; this turns the name into the icon component.
const icons = { book: Book2Icon, prayer: HandHeartIcon, sermon: PlayCircleIcon };

// Full class names so Tailwind can find them.
const themes = {
  bible: { card: "bg-track-bible", text: "text-text-on-fill", tile: "bg-alpha-white-18" },
  prayer: { card: "bg-track-prayer", text: "text-text-on-accent", tile: "bg-alpha-white-30" },
  sermon: { card: "bg-track-sermon", text: "text-text-on-fill", tile: "bg-alpha-white-18" },
};

type TrackCardProps = {
  track: Track;
  selected: boolean;
  onPress: () => void;
};

/** One of the Bible / Prayer / Sermons cards on "Pick what you love" (Figma 1.4). */
export function TrackCard({ track, selected, onPress }: TrackCardProps) {
  const theme = themes[track.theme as keyof typeof themes];
  const Icon = icons[track.icon as keyof typeof icons];

  const ink = useThemeColor("text-primary");
  // Icons need a colour string: dark on the yellow Prayer card, light on the others.
  const iconColor = useThemeColor(track.theme === "prayer" ? "text-on-accent" : "text-on-fill");

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      style={selected ? { boxShadow: `4px 5px 0px 0px ${ink}` } : undefined}
      className={`h-24 flex-row items-center gap-md rounded-[22px] border-[3px] px-lg active:opacity-90 ${
        theme.card
      } ${selected ? "border-text-primary" : "border-transparent"}`}
    >
      <View className={`size-[52px] items-center justify-center rounded-[16px] ${theme.tile}`}>
        <Icon size={28} color={iconColor} />
      </View>

      <View className="flex-1 gap-0.5">
        <Text className={`font-display-bold text-[20px] leading-[24px] ${theme.text}`}>
          {track.title}
        </Text>
        <Text className={`font-sans text-[13px] leading-[18px] ${theme.text}`}>
          {track.description}
        </Text>
      </View>

      {selected ? (
        <CheckCircleIcon size={30} color={iconColor} />
      ) : (
        <View className="size-[30px] rounded-full border-2" style={{ borderColor: iconColor }} />
      )}
    </Pressable>
  );
}
