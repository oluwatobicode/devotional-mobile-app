import { Text, View } from "react-native";

/** Small grey uppercase heading above a group, e.g. "ACCOUNT", with an optional link on the right. */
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
