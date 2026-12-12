import { Switch, Text, View } from "react-native";

import { useThemeColor } from "@/hooks/useThemeColor";

type SettingRowProps = {
  icon: React.ComponentType<{ size?: number; color?: string }>;
  title: string;
  description: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
};

/** Icon, title, grey description and an on/off switch (Figma 2.8). */
export function SettingRow({ icon: Icon, title, description, value, onValueChange }: SettingRowProps) {
  const ink = useThemeColor("text-primary");
  const off = useThemeColor("border-default");
  const on = useThemeColor("brand-green-fill");
  const thumb = useThemeColor("bg-card");

  return (
    <View className="flex-row items-center gap-3">
      <Icon size={22} color={ink} />
      <View className="flex-1 gap-0.5">
        <Text className="font-sans-semibold text-[15px] text-text-primary">{title}</Text>
        <Text className="font-sans text-caption text-text-secondary">{description}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: off, true: on }}
        ios_backgroundColor={off}
        thumbColor={thumb}
        accessibilityLabel={title}
      />
    </View>
  );
}
