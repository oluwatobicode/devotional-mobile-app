import { FireIcon } from "@solar-icons/react-native/bold/fire";
import { BookIcon } from "@solar-icons/react-native/linear/book";
import { FireIcon as FireLinearIcon } from "@solar-icons/react-native/linear/fire";
import { StopwatchIcon } from "@solar-icons/react-native/linear/stopwatch";
import { UsersGroupRoundedIcon } from "@solar-icons/react-native/linear/users-group-rounded";
import { Text, View } from "react-native";

import { useStats } from "@/components/you/useStats";
import { useThemeColor } from "@/hooks/useThemeColor";
import { type Circle, challengeDay, formatCount } from "@/lib/circles";
import { Chip } from "./Chip";
import { Notice } from "./Notice";

// Figma 6.3 · Church-wide circle. Totals only: no member board.
export function ChurchCircleView({ circle }: { circle: Circle }) {
  const church = circle.church;
  const { stats } = useStats();
  const prayer = useThemeColor("track-prayer");
  const purple = useThemeColor("track-sermon");
  const green = useThemeColor("brand-green");
  const coral = useThemeColor("accent-coral");
  const blue = useThemeColor("chip-blue-text");

  if (!church) return null;
  const day = circle.challenge ? challengeDay(circle.challenge) : 1;
  const total = circle.challenge?.totalDays ?? 1;

  return (
    <>
      <View className="gap-2 rounded-lg bg-track-prayer p-lg">
        <Text className="font-sans-semibold text-overline uppercase text-text-on-accent">{church.organisation}</Text>
        <Text className="font-display-bold text-heading-m text-text-on-accent">{circle.name}</Text>
        <Text className="font-sans text-caption text-text-on-accent">
          {church.reach} · {church.dates}
        </Text>
        <View className="flex-row items-center gap-sm">
          <View
            accessibilityRole="progressbar"
            accessibilityLabel={`Day ${day} of ${total}`}
            className="h-2 flex-1 overflow-hidden rounded-[4px] bg-alpha-white-50"
          >
            <View className="h-full rounded-[4px] bg-brand-ink" style={{ width: `${(day / total) * 100}%` }} />
          </View>
          <Text className="font-sans-semibold text-[13px] text-text-on-accent">
            Day {day} of {total}
          </Text>
        </View>
      </View>

      <View className="gap-sm">
        <View className="flex-row gap-sm">
          <Stat icon={<FireIcon size={20} color={prayer} />} value={formatCount(church.prayedToday)} label="prayed today" />
          <Stat
            icon={<UsersGroupRoundedIcon size={20} color={purple} />}
            value={formatCount(church.joined)}
            label="joined"
          />
        </View>
        <View className="flex-row gap-sm">
          <Stat
            icon={<StopwatchIcon size={20} color={green} />}
            value={formatCount(church.minutesPrayed)}
            label="minutes prayed"
          />
          <Stat
            icon={<FireLinearIcon size={20} color={coral} />}
            value={`${stats.streak} ${stats.streak === 1 ? "day" : "days"}`}
            label="your streak"
          />
        </View>
      </View>

      <View className="gap-2 rounded-md bg-bg-card p-4">
        <Text className="font-sans-semibold text-overline uppercase text-text-secondary">Day {day} focus</Text>
        <Text className="font-sans-semibold text-[15px] leading-[20px] text-text-primary">{church.focus}</Text>
        <View className="flex-row flex-wrap gap-xs">
          {church.verses.map((ref) => (
            <Chip key={ref} label={ref} tone="blue" icon={<BookIcon size={14} color={blue} />} />
          ))}
        </View>
      </View>

      <Notice tone="muted">Church-wide circles show totals only. No member board, no one sees your ticks.</Notice>
    </>
  );
}

function Stat({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) {
  return (
    <View accessible accessibilityLabel={`${value} ${label}`} className="flex-1 gap-1 rounded-md bg-bg-card p-md">
      {icon}
      <Text className="font-display-bold text-heading-m text-text-primary">{value}</Text>
      <Text className="font-sans text-caption text-text-secondary">{label}</Text>
    </View>
  );
}
