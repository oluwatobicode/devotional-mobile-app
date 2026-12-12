import { CheckCircleIcon } from "@solar-icons/react-native/bold/check-circle";
import { MoonStarsIcon } from "@solar-icons/react-native/linear/moon-stars";
import { SunFogIcon } from "@solar-icons/react-native/linear/sun-fog";
import { SunIcon } from "@solar-icons/react-native/linear/sun";
import { Pressable, Text, View } from "react-native";

import type { QuietTime } from "@/data/types";
import { useThemeColor } from "@/hooks/useThemeColor";

const icons = { sun: SunIcon, "sun-fog": SunFogIcon, moon: MoonStarsIcon };

type TimeOptionProps = {
  option: QuietTime;
  selected: boolean;
  onPress: () => void;
};

/** Morning / Afternoon / Evening choice on "Daily reminder" (Figma 1.5). */
export function TimeOption({ option, selected, onPress }: TimeOptionProps) {
  const Icon = icons[option.icon as keyof typeof icons];
  const ink = useThemeColor("text-primary");
  const green = useThemeColor("brand-green");

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      className={`h-[68px] flex-row items-center gap-md rounded-[18px] border-2 bg-bg-card px-lg active:opacity-80 ${
        selected ? "border-text-primary" : "border-border-default"
      }`}
    >
      <Icon size={26} color={ink} />

      <View className="flex-1">
        <Text className="font-sans-semibold text-[16px] leading-[20px] text-text-primary">
          {option.label}
        </Text>
        <Text className="font-sans text-[13px] leading-[18px] text-text-secondary">
          {option.display}
        </Text>
      </View>

      {selected ? <CheckCircleIcon size={26} color={green} /> : null}
    </Pressable>
  );
}
