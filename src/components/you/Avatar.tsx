import { Text, View } from "react-native";

import { Lamb } from "@/components/Lamb";
import { useSettings } from "@/stores/settings";

/** "Tolu Adebayo" → "TA" */
export function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

/** Round profile picture: the Lamb, or your initials (picked on Edit profile). */
export function Avatar({ name, size }: { name: string; size: number }) {
  const style = useSettings((s) => s.avatar);

  return (
    <View
      accessibilityLabel={`${name}'s profile picture`}
      className="items-center justify-center overflow-hidden rounded-full border-[2.5px] border-brand-green bg-tint-green"
      style={{ width: size, height: size }}
    >
      {style === "lamb" ? (
        <Lamb pose="happy" height={size - 6} decorative />
      ) : (
        <Text
          className="font-display-bold text-brand-green"
          style={{ fontSize: size * 0.36, lineHeight: size * 0.44 }}
        >
          {initialsOf(name)}
        </Text>
      )}
    </View>
  );
}
