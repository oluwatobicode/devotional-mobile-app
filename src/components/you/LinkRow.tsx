import { AltArrowRightIcon } from "@solar-icons/react-native/linear/alt-arrow-right";
import { Pressable, Text, View } from "react-native";

import { useThemeColor } from "@/hooks/useThemeColor";

type LinkRowProps = {
  icon: React.ComponentType<{ size?: number; color?: string }>;
  title: string;
  description?: string;
  value?: string;
  right?: React.ReactNode;
  onPress?: () => void;
  divider?: boolean;
};

// settings row with an arrow
export function LinkRow({ icon: Icon, title, description, value, right, onPress, divider = false }: LinkRowProps) {
  const ink = useThemeColor("text-primary");

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={value ? `${title}, ${value}` : title}
      className={`min-h-[52px] flex-row items-center gap-3 py-2 active:opacity-70 ${
        divider ? "border-b border-border-default" : ""
      }`}
    >
      <Icon size={22} color={ink} />
      <View className="flex-1 gap-px">
        <Text className="font-sans-semibold text-[15px] leading-[20px] text-text-primary">{title}</Text>
        {description ? (
          <Text className="font-sans text-caption text-text-secondary">{description}</Text>
        ) : null}
      </View>
      {value ? <Text className="font-sans text-[13px] text-text-secondary">{value}</Text> : null}
      {right}
      {onPress ? <AltArrowRightIcon size={18} color={ink} /> : null}
    </Pressable>
  );
}

// card that groups link rows
export function RowGroup({ children }: { children: React.ReactNode }) {
  return <View className="rounded-md bg-bg-card px-md py-0.5">{children}</View>;
}
