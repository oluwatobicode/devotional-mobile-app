import { Pressable, Text, View } from "react-native";

type ActionRowProps = {
  icon: React.ReactNode;
  box: string;
  title: string;
  titleClass?: string;
  description: string;
  right?: React.ReactNode;
  disabled?: boolean;
  onPress: () => void;
};

/** One tappable row in an actions sheet (Figma 6.4): icon box, title, grey line, optional right side. */
export function ActionRow({ icon, box, title, titleClass, description, right, disabled, onPress }: ActionRowProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      className={`flex-row items-center gap-3 py-sm ${disabled ? "opacity-50" : "active:opacity-70"}`}
    >
      <View className={`size-[38px] items-center justify-center rounded-sm ${box}`}>{icon}</View>
      <View className="flex-1 gap-0.5">
        <Text className={`font-sans-semibold text-[15px] ${titleClass ?? "text-text-primary"}`}>{title}</Text>
        <Text className="font-sans text-caption text-text-secondary">{description}</Text>
      </View>
      {right}
    </Pressable>
  );
}
