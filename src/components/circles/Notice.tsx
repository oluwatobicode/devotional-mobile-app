import { ShieldCheckIcon } from "@solar-icons/react-native/linear/shield-check";
import { Text, View } from "react-native";

import { useThemeColor } from "@/hooks/useThemeColor";

type NoticeProps = {
  children: React.ReactNode;
  /** green = privacy tip (6.1), muted = grey note (6.3, 7.5). */
  tone?: "green" | "muted";
  icon?: React.ComponentType<{ size?: number; color?: string }>;
};

/** Small rounded box with an icon and a line of text. */
export function Notice({ children, tone = "green", icon: Icon = ShieldCheckIcon }: NoticeProps) {
  const green = useThemeColor("chip-green-text");
  const grey = useThemeColor("text-secondary");

  return (
    <View
      className={`flex-row items-center gap-sm rounded-[14px] px-md py-sm ${
        tone === "green" ? "bg-chip-green-bg" : "bg-bg-muted"
      }`}
    >
      <Icon size={18} color={tone === "green" ? green : grey} />
      <Text
        className={`flex-1 font-sans text-caption ${tone === "green" ? "text-text-primary" : "text-text-secondary"}`}
      >
        {children}
      </Text>
    </View>
  );
}
