import { AltArrowLeftIcon } from "@solar-icons/react-native/linear/alt-arrow-left";
import { AltArrowRightIcon } from "@solar-icons/react-native/linear/alt-arrow-right";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import type { TrackId } from "@/data/types";
import { useThemeColor } from "@/hooks/useThemeColor";
import type { DoneByDay } from "@/lib/progress";
import { type DayStatus, dayStatus, monthWeeks } from "./stats";

const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];

// Full class names so Tailwind can find them.
const cell: Record<DayStatus, { box: string; text: string }> = {
  done: { box: "bg-brand-green-fill", text: "text-text-on-dark" },
  grace: { box: "bg-chip-orange-bg", text: "text-chip-orange-text" },
  today: { box: "bg-chip-green-bg border-2 border-brand-green", text: "text-chip-green-text" },
  none: { box: "", text: "text-text-secondary" },
};

type Props = { progress: { done: DoneByDay; plan: TrackId[]; graceUsed: string[] } };

/** Month view of your streak: green = full day, orange = grace day, outline = today. */
export function MonthCalendar({ progress }: Props) {
  const today = new Date();
  // 0 = this month, -1 = last month, …
  const [offset, setOffset] = useState(0);
  const month = new Date(today.getFullYear(), today.getMonth() + offset, 1);
  const weeks = monthWeeks(month.getFullYear(), month.getMonth());
  const title = month.toLocaleDateString("en-GB", { month: "long", year: "numeric" });

  const ink = useThemeColor("text-primary");
  const faded = useThemeColor("border-default");

  return (
    <View className="gap-2 rounded-md bg-bg-card p-md">
      <View className="flex-row items-center justify-between">
        <Pressable
          onPress={() => setOffset(offset - 1)}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Previous month"
          className="active:opacity-60"
        >
          <AltArrowLeftIcon size={18} color={ink} />
        </Pressable>
        <Text className="font-sans-semibold text-label-m text-text-primary">{title}</Text>
        <Pressable
          onPress={() => setOffset(offset + 1)}
          disabled={offset === 0}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Next month"
          className="active:opacity-60"
        >
          <AltArrowRightIcon size={18} color={offset === 0 ? faded : ink} />
        </Pressable>
      </View>

      <View className="flex-row justify-between">
        {WEEKDAYS.map((d, i) => (
          <Text
            key={i}
            className="w-10 text-center font-sans-semibold text-[11px] uppercase tracking-[0.66px] text-text-secondary"
          >
            {d}
          </Text>
        ))}
      </View>

      {weeks.map((week, w) => (
        <View key={w} className="flex-row justify-between">
          {week.map((date, i) => {
            if (!date) return <View key={i} className="h-8 w-10" />;
            const status = dayStatus(progress, date, today);
            return (
              <View
                key={i}
                accessibilityLabel={`${date.getDate()}${status === "none" ? "" : `, ${status}`}`}
                className={`h-8 w-10 items-center justify-center rounded-[16px] ${cell[status].box}`}
              >
                <Text className={`font-sans-semibold text-[13px] ${cell[status].text}`}>
                  {date.getDate()}
                </Text>
              </View>
            );
          })}
        </View>
      ))}

      <View className="flex-row items-center gap-3">
        <Legend dot="bg-brand-green-fill" label="Done" />
        <Legend dot="bg-track-prayer" label="Grace day" />
        <Legend dot="bg-chip-green-bg" label="Today" />
      </View>
    </View>
  );
}

function Legend({ dot, label }: { dot: string; label: string }) {
  return (
    <View className="flex-row items-center gap-1">
      <View className={`size-2 rounded-full ${dot}`} />
      <Text className="font-sans text-[11px] text-text-secondary">{label}</Text>
    </View>
  );
}
