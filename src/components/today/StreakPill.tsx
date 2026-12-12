import { FireIcon } from "@solar-icons/react-native/bold/fire";
import { Text, View } from "react-native";

import { useThemeColor } from "@/hooks/useThemeColor";

// s: Today header · m: Missed a day · l: Full day!
const sizes = {
  s: { box: "px-3 py-2", icon: 16, text: "text-[13px]" },
  m: { box: "h-[38px] px-4", icon: 18, text: "text-[14px]" },
  l: { box: "h-11 px-5", icon: 20, text: "text-[16px]" },
};

type StreakPillProps = {
  days: number;
  size?: keyof typeof sizes;
  /** "days" → "12 days", "streak" → "12-day streak" */
  format?: "days" | "streak";
};

export function StreakPill({ days, size = "s", format = "days" }: StreakPillProps) {
  const flame = useThemeColor("deco-flame");
  const { box, icon, text } = sizes[size];
  const label = format === "streak" ? `${days}-day streak` : `${days} ${days === 1 ? "day" : "days"}`;

  return (
    <View
      accessible
      accessibilityLabel={`${days} day streak`}
      className={`flex-row items-center gap-xs rounded-full bg-brand-ink ${box}`}
    >
      <FireIcon size={icon} color={flame} />
      <Text className={`font-sans-semibold text-text-on-dark ${text}`}>{label}</Text>
    </View>
  );
}
