import { FireIcon } from "@solar-icons/react-native/bold/fire";
import { Book2Icon } from "@solar-icons/react-native/linear/book-2";
import { CalendarIcon } from "@solar-icons/react-native/linear/calendar";
import { HandHeartIcon } from "@solar-icons/react-native/linear/hand-heart";
import { PlayCircleIcon } from "@solar-icons/react-native/linear/play-circle";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { CenterHeader } from "@/components/CenterHeader";
import { Lamb } from "@/components/Lamb";
import { ScreenView } from "@/components/Screen";
import { BadgeIcon } from "@/components/you/BadgeIcon";
import { daysThisWeek, type HeatLevel, heatLevel } from "@/components/you/stats";
import { useStats } from "@/components/you/useStats";
import type { TrackId } from "@/data/types";
import { useThemeColor } from "@/hooks/useThemeColor";
import { addDays, weekOf } from "@/lib/dates";
import { type DoneByDay, graceDaysLeft } from "@/lib/progress";

const WEEKS = 15; // columns in the heatmap

// Full class names so Tailwind can find them.
const heat: Record<HeatLevel, string> = {
  0: "bg-bg-muted",
  1: "bg-deco-heat-2",
  2: "bg-deco-heat-3",
  3: "bg-brand-green-fill",
};

// Figma 8.2 · Your walk (progress)
export default function WalkScreen() {
  const { progress, stats, badges } = useStats();
  const today = new Date();
  const graceLeft = graceDaysLeft(progress.graceUsed, today);
  const white = useThemeColor("text-on-dark");
  const ink = useThemeColor("text-primary");

  // Columns are weeks (oldest on the left), rows are Monday to Sunday.
  const firstMonday = addDays(weekOf(today)[0], -7 * (WEEKS - 1));
  const columns = Array.from({ length: WEEKS }, (_, w) => weekOf(addDays(firstMonday, 7 * w)));
  const range = `${firstMonday.toLocaleDateString("en-GB", { month: "short" })} – ${today.toLocaleDateString("en-GB", { month: "short" })}`;

  const earnedFirst = [...badges.filter((b) => b.earned), ...badges.filter((b) => !b.earned)].slice(0, 4);

  return (
    <ScreenView>
      <CenterHeader title="Your walk" tone="soft" />

      <View className="h-[101px] flex-row items-center gap-sm rounded-[22px] bg-brand-green-fill px-sm">
        {/* Figma uses "Lamb · Party"; closest pose we have is "happy". */}
        <Lamb pose="party" height={74} decorative />
        <View className="flex-1 gap-1">
          <View className="flex-row items-center gap-1.5">
            <FireIcon size={20} color={white} />
            <Text className="font-display-bold text-[20px] text-text-on-dark">
              {stats.streak}-day streak
            </Text>
          </View>
          <Text className="font-sans text-[13px] text-text-on-dark">
            {graceLeft} grace {graceLeft === 1 ? "day" : "days"} left this month
          </Text>
        </View>
      </View>

      <Card>
        <View className="flex-row items-center gap-1.5">
          <CalendarIcon size={18} color={ink} />
          <Text className="flex-1 font-sans-semibold text-[15px] text-text-primary">Activity</Text>
          <Text className="font-sans text-[11px] text-text-secondary">{range}</Text>
        </View>

        <View className="flex-row gap-1" accessibilityLabel="Activity for the last 15 weeks">
          {columns.map((week, w) => (
            <View key={w} className="flex-1 gap-1">
              {week.map((day, d) => (
                <View
                  key={d}
                  className={`h-3.5 rounded-[3px] ${day > today ? "opacity-0" : heat[heatLevel(progress, day)]}`}
                />
              ))}
            </View>
          ))}
        </View>

        <View className="flex-row items-center justify-end gap-1">
          <Text className="mr-1 font-sans text-[11px] text-text-secondary">Less</Text>
          {([0, 1, 2, 3] as const).map((level) => (
            <View key={level} className={`size-2.5 rounded-[3px] ${heat[level]}`} />
          ))}
          <Text className="ml-1 font-sans text-[11px] text-text-secondary">Full day</Text>
        </View>
      </Card>

      <Card>
        <Text className="font-sans-semibold text-[15px] text-text-primary">This week</Text>
        <WeekBar done={progress.done} track="bible" label="Bible" icon={Book2Icon} color="track-bible" bar="bg-track-bible" />
        <WeekBar done={progress.done} track="prayer" label="Prayer" icon={HandHeartIcon} color="track-prayer" bar="bg-track-prayer" />
        <WeekBar done={progress.done} track="sermons" label="Sermons" icon={PlayCircleIcon} color="track-sermon" bar="bg-track-sermon" />
      </Card>

      <Text className="font-sans-semibold text-[15px] text-text-primary">Badges</Text>
      <Pressable
        onPress={() => router.push("/settings/badges")}
        accessibilityRole="button"
        accessibilityLabel="See all badges"
        className="flex-row gap-sm"
      >
        {earnedFirst.map((badge) => (
          <BadgeIcon key={badge.id} badge={badge} shape="tile" />
        ))}
      </Pressable>
    </ScreenView>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return <View className="gap-3 rounded-[20px] bg-bg-card p-[14px]">{children}</View>;
}

type WeekBarProps = {
  done: DoneByDay;
  track: TrackId;
  label: string;
  icon: React.ComponentType<{ size?: number; color?: string }>;
  color: "track-bible" | "track-prayer" | "track-sermon";
  bar: string;
};

/** "Bible ▓▓▓▓░░ 5/7 days" */
function WeekBar({ done, track, label, icon: Icon, color, bar }: WeekBarProps) {
  const count = daysThisWeek(done, track, new Date());
  const tint = useThemeColor(color);
  const summary = track === "sermons" ? `${count} watched` : `${count}/7 days`;

  return (
    <View className="flex-row items-center gap-sm" accessible accessibilityLabel={`${label}, ${summary} this week`}>
      <Icon size={20} color={tint} />
      <Text className="w-[60px] font-sans text-[14px] text-text-primary">{label}</Text>
      <View className="h-2 flex-1 overflow-hidden rounded-[4px] bg-bg-muted">
        <View className={`h-2 rounded-[4px] ${bar}`} style={{ width: `${(count / 7) * 100}%` }} />
      </View>
      <Text className="w-[72px] text-right font-sans text-[12px] text-text-secondary">{summary}</Text>
    </View>
  );
}
