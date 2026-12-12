import { CheckCircleIcon } from "@solar-icons/react-native/bold/check-circle";
import { Pressable, Text, View } from "react-native";

import { useThemeColor } from "@/hooks/useThemeColor";

type OptionCardProps = {
  title: string;
  description: string;
  selected: boolean;
  onPress: () => void;
  /** Coloured square on the left with an icon inside. Leave out for a text-only option. */
  icon?: React.ReactNode;
  /** Background class for the icon square, e.g. "bg-chip-green-bg". */
  iconBox?: string;
};

/** A choice in a list where you pick one (circle type, challenge, role). */
export function OptionCard({ title, description, selected, onPress, icon, iconBox }: OptionCardProps) {
  const green = useThemeColor("brand-green-fill");

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={`${title}. ${description}`}
      className={`flex-row items-center gap-3 rounded-md bg-bg-card p-[14px] active:opacity-80 ${
        selected ? "border-2 border-text-primary" : "border-[1.5px] border-border-default"
      }`}
    >
      {icon ? (
        <View className={`size-[38px] items-center justify-center rounded-sm ${iconBox ?? "bg-bg-muted"}`}>
          {icon}
        </View>
      ) : null}
      <View className="flex-1 gap-0.5">
        <Text className="font-sans-semibold text-[15px] text-text-primary">{title}</Text>
        <Text className="font-sans text-caption text-text-secondary">{description}</Text>
      </View>
      {selected ? (
        <CheckCircleIcon size={22} color={green} />
      ) : (
        <View className="size-[20px] rounded-full border-[1.5px] border-border-default" />
      )}
    </Pressable>
  );
}
