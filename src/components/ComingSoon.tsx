import { Text, View } from 'react-native';

/** Temporary screen for routes that are not built yet. */
export function ComingSoon({ title }: { title: string }) {
  return (
    <View className="flex-1 items-center justify-center bg-bg-app px-xl">
      <Text className="font-display text-display-l text-text-primary">{title}</Text>
      <Text className="mt-sm font-sans text-body-m text-text-secondary">Coming soon</Text>
    </View>
  );
}
