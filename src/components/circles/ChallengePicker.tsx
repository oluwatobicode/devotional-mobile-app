import { StopwatchIcon } from "@solar-icons/react-native/linear/stopwatch";
import { Pressable, Text, View } from "react-native";

import { useThemeColor } from "@/hooks/useThemeColor";
import { findChallenge, ruleText } from "@/lib/circles";
import { CHALLENGE_COLORS, CHALLENGE_ICONS } from "./challengeStyle";
import { OptionCard } from "./OptionCard";

/** The challenges offered when making a circle (Figma 7.2). */
const PICKER_IDS = ["prayer-21", "gospels-30", "psalms-7", "thanks-40"];

type ChallengePickerProps = {
  /** null = "No challenge". */
  value: string | null;
  onChange: (id: string | null) => void;
  minutes: number;
  onMinutesChange: (minutes: number) => void;
};

/** List of challenges, "No challenge", and the daily minutes for prayer challenges. */
export function ChallengePicker({ value, onChange, minutes, onMinutesChange }: ChallengePickerProps) {
  const selected = value ? findChallenge(value) : undefined;
  // Started from a tile on Challenges (6.5) that isn't in the short list: show it at the top.
  const ids = selected && !PICKER_IDS.includes(selected.id) ? [selected.id, ...PICKER_IDS] : PICKER_IDS;

  return (
    <View className="gap-sm">
      {ids.map((id) => {
        const c = findChallenge(id)!;
        const style = CHALLENGE_COLORS[c.color];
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

function ChallengeIcon({ name, token }: { name: string; token: Parameters<typeof useThemeColor>[0] }) {
  const color = useThemeColor(token);
  const Icon = CHALLENGE_ICONS[name] ?? CHALLENGE_ICONS.star;
  return <Icon size={20} color={color} />;
}

const STEP = 5;

/** "Daily rule  − 30 min +" */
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
