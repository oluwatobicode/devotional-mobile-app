import { AltArrowRightIcon } from "@solar-icons/react-native/linear/alt-arrow-right";
import { CalendarIcon } from "@solar-icons/react-native/linear/calendar";
import { Pressable, Text, View } from "react-native";

import { useThemeColor } from "@/hooks/useThemeColor";

type Plan = { title: string; totalDays: number; currentDay: number; todayReading: string };

/** A reading plan in progress, with a progress bar (Figma 2.11). */
export function PlanCard({ plan, onPress }: { plan: Plan; onPress: () => void }) {
  const bible = useThemeColor("track-bible");
  const secondary = useThemeColor("text-secondary");
  const percent = Math.round((plan.currentDay / plan.totalDays) * 100);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${plan.title}, day ${plan.currentDay} of ${plan.totalDays}`}
      className="gap-2 rounded-md bg-bg-card px-4 py-md active:opacity-80"
    >
      <View className="flex-row items-center gap-sm">
        <View className="size-10 items-center justify-center rounded-sm bg-chip-blue-bg">
          <CalendarIcon size={20} color={bible} />
        </View>
        <View className="flex-1 gap-0.5">
          <Text className="font-sans-semibold text-[15px] text-text-primary">{plan.title}</Text>
          <Text className="font-sans text-caption text-text-secondary">
            Day {plan.currentDay} of {plan.totalDays} · today: {plan.todayReading}
          </Text>
        </View>
        <AltArrowRightIcon size={18} color={secondary} />
      </View>

      <View className="h-1.5 overflow-hidden rounded-[3px] bg-border-default">
        <View className="h-full rounded-[3px] bg-track-bible" style={{ width: `${percent}%` }} />
      </View>
    </Pressable>
  );
}
