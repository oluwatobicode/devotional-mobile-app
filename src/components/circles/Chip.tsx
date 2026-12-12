import { Text, View } from "react-native";

export type ChipTone = "green" | "purple" | "blue" | "orange" | "prayer" | "muted";

const tones: Record<ChipTone, { box: string; text: string }> = {
  green: { box: "bg-chip-green-bg", text: "text-chip-green-text" },
  purple: { box: "bg-chip-purple-bg", text: "text-chip-purple-text" },
  blue: { box: "bg-chip-blue-bg", text: "text-chip-blue-text" },
  orange: { box: "bg-chip-orange-bg", text: "text-chip-orange-text" },
  prayer: { box: "bg-track-prayer", text: "text-text-on-accent" },
  muted: { box: "bg-bg-muted", text: "text-text-secondary" },
};

/** Small rounded label, e.g. "Doer", "Partner", "Day 8 of 21". */
export function Chip({ label, tone = "green", icon }: { label: string; tone?: ChipTone; icon?: React.ReactNode }) {
  const t = tones[tone];
  return (
    <View className={`flex-row items-center gap-1 self-start rounded-full px-2 py-[3px] ${t.box}`}>
      {icon}
      <Text className={`font-sans-semibold text-[11px] leading-[15px] ${t.text}`}>{label}</Text>
    </View>
  );
}

/** The role chip next to a member's name. */
export function RoleChip({ role }: { role: "doer" | "supporter" }) {
  return role === "doer" ? <Chip label="Doer" tone="green" /> : <Chip label="Supporter" tone="purple" />;
}
