import { StopwatchIcon } from "@solar-icons/react-native/linear/stopwatch";
import { Text, View } from "react-native";

import { Lamb } from "@/components/Lamb";
import { useThemeColor } from "@/hooks/useThemeColor";
import { type CircleChallenge, challengeDay } from "@/lib/circles";

/** Green card at the top of a circle: challenge name, Day X of N, daily rule, progress, Lamb. */
export function ChallengeHeader({ challenge }: { challenge: CircleChallenge }) {
  const onDark = useThemeColor("text-on-dark");
  const day = challengeDay(challenge);

  return (
    <View className="flex-row items-center gap-xs rounded-lg bg-brand-green-fill py-4 pl-lg pr-3">
      <View className="flex-1 items-start gap-xs">
        <Text className="font-sans-semibold text-overline uppercase text-text-on-dark">{challenge.label}</Text>
        <Text className="font-display-bold text-heading-m text-text-on-dark">
          Day {day} of {challenge.totalDays}
        </Text>
        <View className="flex-row items-center gap-xs rounded-full bg-alpha-white-18 px-sm py-1">
          <StopwatchIcon size={14} color={onDark} />
          <Text className="font-sans-semibold text-caption text-text-on-dark">Rule: {challenge.rule}</Text>
        </View>
        <View
          accessibilityRole="progressbar"
          accessibilityLabel={`Day ${day} of ${challenge.totalDays}`}
          className="h-1.5 w-[200px] overflow-hidden rounded-[3px] bg-alpha-white-30"
        >
          <View
            className="h-full rounded-[3px] bg-text-on-dark"
            style={{ width: `${(day / challenge.totalDays) * 100}%` }}
          />
        </View>
      </View>
      <Lamb pose="praying" height={104} decorative />
    </View>
  );
}
