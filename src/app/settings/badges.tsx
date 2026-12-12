import { Text, View } from "react-native";

import { CenterHeader } from "@/components/CenterHeader";
import { Lamb } from "@/components/Lamb";
import { ScreenView } from "@/components/Screen";
import { BadgeIcon } from "@/components/you/BadgeIcon";
import { type Badge, nextBadge } from "@/components/you/stats";
import { useStats } from "@/components/you/useStats";

// Figma 8.4 · All badges
export default function BadgesScreen() {
  const { badges, earned } = useStats();
  const next = nextBadge(badges);

  // Earned first, then locked. Split into rows of 3.
  const sorted = [...badges.filter((b) => b.earned), ...badges.filter((b) => !b.earned)];
  const rows: Badge[][] = [];
  for (let i = 0; i < sorted.length; i += 3) rows.push(sorted.slice(i, i + 3));

  return (
    <ScreenView>
      <CenterHeader title="Badges" tone="soft" />

      <View className="flex-row items-center gap-sm">
        <View className="flex-1 gap-1">
          <Text accessibilityRole="header" className="font-display text-display-l text-text-primary">
            {earned} of {badges.length} earned
          </Text>
          {next ? (
            <Text className="font-sans text-body-m text-text-secondary">
              Next up: {next.title}. {next.hint}.
            </Text>
          ) : null}
        </View>
        {/* Figma uses "Lamb · Party"; closest pose we have is "happy". */}
        <Lamb pose="party" height={104} decorative />
      </View>

      {rows.map((row, i) => (
        <View key={i} className="flex-row gap-sm">
          {row.map((badge) => (
            <BadgeCard key={badge.id} badge={badge} />
          ))}
          {/* Keep cards the same width in a short last row. */}
          {Array.from({ length: 3 - row.length }, (_, j) => (
            <View key={`gap-${j}`} className="flex-1" />
          ))}
        </View>
      ))}
    </ScreenView>
  );
}

function BadgeCard({ badge }: { badge: Badge }) {
  const { earned } = badge;
  return (
    <View
      accessible
      accessibilityLabel={`${badge.title}, ${earned ? "earned" : `locked, ${badge.hint}`}`}
      className={`flex-1 items-center gap-xs rounded-md px-2 py-3 ${earned ? "bg-bg-card" : "bg-bg-muted"}`}
    >
      <BadgeIcon badge={badge} shape="circle" lockedBg="bg-bg-card" />
      <Text
        className={`text-center font-sans-semibold text-[12px] leading-[16px] ${
          earned ? "text-text-primary" : "text-text-secondary"
        }`}
      >
        {badge.title}
      </Text>
      <Text className="text-center font-sans text-[11px] leading-[15px] text-text-secondary">
        {earned ? badge.subtitle : badge.hint}
      </Text>
    </View>
  );
}
