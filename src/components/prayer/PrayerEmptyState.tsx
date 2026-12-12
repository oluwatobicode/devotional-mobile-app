import { Text, View } from "react-native";

import { Lamb, type LambPose } from "@/components/Lamb";

type PrayerEmptyStateProps = {
  pose: LambPose;
  lambHeight: number;
  title: string;
  body: string;
};

/** Lamb, title and a short explanation (Figma 11.10 and 11.11). */
export function PrayerEmptyState({ pose, lambHeight, title, body }: PrayerEmptyStateProps) {
  return (
    <View className="items-center gap-sm px-sm pt-2">
      <Lamb pose={pose} height={lambHeight} decorative />
      <Text className="text-center font-display-bold text-heading-m text-text-primary">{title}</Text>
      <Text className="text-center font-sans text-body-m text-text-secondary">{body}</Text>
    </View>
  );
}
