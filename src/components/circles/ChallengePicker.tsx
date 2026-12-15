import { StopwatchIcon } from "@solar-icons/react-native/linear/stopwatch";
import { Pressable, Text, View } from "react-native";

import { useChallenges } from "@/hooks/catalog/useCatalog";
import { useThemeColor } from "@/hooks/useThemeColor";
import { findChallenge, ruleText } from "@/lib/circles";
import { CHALLENGE_COLORS, CHALLENGE_ICONS } from "./challengeStyle";
import { OptionCard } from "./OptionCard";

const PICKER_IDS = ["prayer-21", "gospels-30", "psalms-7", "thanks-40"];

type ChallengePickerProps = {
  value: string | null;
  onChange: (id: string | null) => void;
  minutes: number;
  onMinutesChange: (minutes: number) => void;
};

// list of challenges to pick from
export function ChallengePicker({ value, onChange, minutes, onMinutesChange }: ChallengePickerProps) {
  const challenges = useChallenges();
  const selected = value ? findChallenge(value, challenges) : undefined;
  const picks = PICKER_IDS.filter((id) => findChallenge(id, challenges));
  const ids = selected && !picks.includes(selected.id) ? [selected.id, ...picks] : picks;

  return (
    <View className="gap-sm">
      {ids.map((id) => {
        const c = findChallenge(id, challenges)!;
        const style = CHALLENGE_COLORS[c.color] ?? CHALLENGE_COLORS.prayer;
        return (
          <OptionCard
            key={id}
            title={c.title}
            description={`${ruleText(c, value === id ? minutes : undefined)} · ${c.days} days`}
            selected={value === id}
            onPress={() => onChange(id)}
            icon={<ChallengeIcon name={c.icon} token={style.icon} />}
            iconBox={style.box}
          />
        );
      })}
      <OptionCard
        title="No challenge"
        description="Just pray for each other"
        selected={value === null}
        onPress={() => onChange(null)}
      />
      {selected?.kind === "prayer" && selected.rule.includes("{minutes}") ? (
        <MinutesStepper minutes={minutes} onChange={onMinutesChange} />
      ) : null}
    </View>
  );
}

// icon for a challenge
function ChallengeIcon({ name, token }: { name: string; token: Parameters<typeof useThemeColor>[0] }) {
  const color = useThemeColor(token);
  const Icon = CHALLENGE_ICONS[name] ?? CHALLENGE_ICONS.star;
  return <Icon size={20} color={color} />;
}

const STEP = 5;

// stepper for daily prayer minutes
function MinutesStepper({ minutes, onChange }: { minutes: number; onChange: (m: number) => void }) {
  const warn = useThemeColor("chip-orange-text");

  return (
    <View className="flex-row items-center gap-sm rounded-[14px] bg-chip-orange-bg px-md py-3">
      <StopwatchIcon size={20} color={warn} />
      <Text className="flex-1 font-sans-semibold text-label-m text-text-primary">Daily rule</Text>
      <Pressable
        onPress={() => onChange(Math.max(STEP, minutes - STEP))}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel="Fewer minutes"
        className="px-2 active:opacity-60"
      >
        <Text className="font-sans-semibold text-[18px] text-text-primary">−</Text>
      </Pressable>
      <Text className="min-w-[56px] text-center font-sans-bold text-label-m text-text-primary">{minutes} min</Text>
      <Pressable
        onPress={() => onChange(Math.min(120, minutes + STEP))}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel="More minutes"
        className="px-2 active:opacity-60"
      >
        <Text className="font-sans-semibold text-[18px] text-text-primary">+</Text>
      </Pressable>
    </View>
  );
}
