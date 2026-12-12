import { Text, View } from "react-native";

import { dayKey, weekOf } from "@/lib/dates";
import { keepsStreak } from "@/lib/progress";

const LABELS = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"];

type WeekStripProps = { today: Date; progress: Parameters<typeof keepsStreak>[0] };

/** This week, Monday to Sunday. Green = streak kept that day (done or grace day), ink = today. */
export function WeekStrip({ today, progress }: WeekStripProps) {
  const todayKey = dayKey(today);

  return (
    <View className="flex-row justify-between">
      {weekOf(today).map((date, i) => {
        const isToday = dayKey(date) === todayKey;
        const complete = !isToday && date < today && keepsStreak(progress, date);

        const box = isToday ? "bg-brand-ink" : complete ? "bg-chip-green-bg" : "bg-transparent";
        const text = isToday
          ? "text-text-on-dark"
          : complete
            ? "text-chip-green-text"
            : "text-text-secondary";

        return (
          <View
            key={LABELS[i]}
            accessible
            accessibilityLabel={`${LABELS[i]} ${date.getDate()}${
              isToday ? ", today" : complete ? ", done" : ""
            }`}
            className={`h-12 w-11 items-center justify-center rounded-[22px] ${box}`}
          >
            <Text className={`font-sans-semibold text-[10px] leading-[14px] ${text}`}>
              {LABELS[i]}
            </Text>
            <Text className={`font-sans-semibold text-[15px] leading-[20px] ${text}`}>
              {date.getDate()}
            </Text>
          </View>
        );
      })}
    </View>
  );
}
