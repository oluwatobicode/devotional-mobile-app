import { MenuDotsIcon } from "@solar-icons/react-native/linear/menu-dots";
import { Pressable } from "react-native";

import { useThemeColor } from "@/hooks/useThemeColor";

// small dots button that opens a card's menu
export function MoreButton({ label, onPress }: { label: string; onPress: () => void }) {
  const secondary = useThemeColor("text-secondary");

  return (
    <Pressable
      onPress={onPress}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel={label}
      className="active:opacity-60"
    >
      <MenuDotsIcon size={20} color={secondary} />
    </Pressable>
  );
}
