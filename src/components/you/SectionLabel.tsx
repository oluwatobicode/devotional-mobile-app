import { Text, View } from "react-native";

// small uppercase section heading
export function SectionLabel({ children, right }: { children: string; right?: React.ReactNode }) {
  return (
    <View className="flex-row items-center justify-between">
      <Text accessibilityRole="header" className="font-sans-semibold text-overline uppercase text-text-secondary">
        {children}
      </Text>
      {right}
    </View>
  );
}
