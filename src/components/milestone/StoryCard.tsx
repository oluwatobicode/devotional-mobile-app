import type { ComponentRef, Ref } from "react";
import { Text, View } from "react-native";

import { Lamb } from "@/components/Lamb";

type StoryCardProps = {
  ref?: Ref<ComponentRef<typeof View>>;
  days: number;
  chapters: number;
  prayer: string;
  sermons: number;
  footer: string;
};

// streak milestone card for sharing
export function StoryCard({ ref, days, chapters, prayer, sermons, footer }: StoryCardProps) {
  const stats = [
    { value: String(chapters), label: chapters === 1 ? "chapter" : "chapters" },
    { value: prayer, label: "prayer" },
    { value: String(sermons), label: sermons === 1 ? "sermon" : "sermons" },
  ];

  return (
    <View
      ref={ref}
      collapsable={false}
      className="h-[693px] w-[390px] items-center gap-[12px] bg-brand-green-fill px-[28px] pb-[28px] pt-[36px]"
    >
      <View className="rounded-full bg-alpha-black-20 px-[12px] py-[5px]">
        <Text className="font-sans-semibold text-caption text-text-on-dark">
          {`LAMBA · ${days}-DAY STREAK`}
        </Text>
      </View>
      <Text className="font-display text-[110px] leading-[108px] tracking-[-2.2px] text-text-on-dark">
        {days}
      </Text>
      <Text className="font-display-bold text-heading-m text-text-on-dark">days with God</Text>

      <Lamb pose="at-the-cross" height={200} decorative />

      <View className="w-full flex-row gap-sm">
        {stats.map((s) => (
          <View key={s.label} className="flex-1 items-center gap-[2px] rounded-[16px] bg-alpha-black-20 px-[8px] py-sm">
            <Text className="font-sans-bold text-heading-s text-text-on-dark">{s.value}</Text>
            <Text className="font-sans text-caption text-text-on-dark">{s.label}</Text>
          </View>
        ))}
      </View>

      <Text className="text-center font-sans text-caption text-text-on-dark">{footer}</Text>
    </View>
  );
}
