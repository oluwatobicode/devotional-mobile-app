import type { TabTriggerSlotProps } from "expo-router/ui";
import { Pressable, View } from "react-native";

import { useThemeColor } from "@/hooks/useThemeColor";

type NavItemProps = Omit<TabTriggerSlotProps, "ref"> & {
  label: string;
  icon: React.ComponentType<{ size?: number; color?: string }>;
};

// one tab in the bottom tab bar
export function NavItem({
  label,
  icon: IconComponent,
  isFocused,
  href: _href,
  ...props
}: NavItemProps) {
  const onDark = useThemeColor("text-on-dark");
  const inactive = useThemeColor("nav-inactive");
  const pill = useThemeColor("brand-green-fill");

  return (
    <Pressable
      {...props}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: isFocused }}
      style={{ flex: 1 }}
      className="h-11 items-center justify-center active:opacity-80"
    >
      <View className="h-11 w-[70px] items-center justify-center">
        <View
          className="absolute inset-0"
          style={{ borderRadius: 22, backgroundColor: pill, opacity: isFocused ? 1 : 0 }}
        />
        <IconComponent size={22} color={isFocused ? onDark : inactive} />
      </View>
    </Pressable>
  );
}
