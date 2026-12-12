import { CheckCircleIcon } from "@solar-icons/react-native/bold/check-circle";
import type { ComponentRef, Ref } from "react";
import { Text, View } from "react-native";

import { Lamb } from "@/components/Lamb";
import { useThemeColor } from "@/hooks/useThemeColor";

type RecapStoryCardProps = {
  ref?: Ref<ComponentRef<typeof View>>;
  /** "December" */
  month: string;
  year: number;
  stats: { value: string; label: string }[];
  answered: number;
  /** "Finished Ruth, Jonah and James". Left out when there is nothing to say. */
  books?: string;
  /** "lamba.app · CCI Lekki" */
  footer: string;
};

/**
 * Figma 8.6 · Monthly recap story card (9:16). Like the streak StoryCard it is never seen on
 * screen: the recap draws it off to the side and shares a picture of it. Fixed 390 × 693.
 */
export function RecapStoryCard({ ref, month, year, stats, answered, books, footer }: RecapStoryCardProps) {
  const green = useThemeColor("brand-green");
  const rows = [stats.slice(0, 2), stats.slice(2, 4)];

  return (
    // collapsable={false} stops Android from optimising this View away before the snapshot.
    <View
      ref={ref}
      collapsable={false}
      className="h-[693px] w-[390px] items-center gap-md bg-brand-green-fill px-[28px] pb-[28px] pt-[36px]"
    >
      <View className="rounded-full bg-alpha-white-18 px-sm py-1">
        <Text className="font-sans-semibold text-caption uppercase text-text-on-dark">
          {`LAMBA · ${month} ${year}`}
        </Text>
      </View>
      <Text className="w-full text-center font-display text-display-l text-text-on-dark">
        {`My ${month} with God`}
      </Text>

      <Lamb pose="too-cool" height={170} decorative />

      <View className="w-full gap-sm">
        {rows.map((row, i) => (
          <View key={i} className="flex-row gap-sm">
            {row.map((s) => (
              <View key={s.label} className="flex-1 gap-[2px] rounded-md bg-alpha-black-20 px-md py-3">
                <Text className="font-display-bold text-heading-m text-text-on-dark">{s.value}</Text>
                <Text className="font-sans text-caption text-text-on-dark">{s.label}</Text>
              </View>
            ))}
          </View>
        ))}
      </View>

      <View className="w-full flex-row items-center justify-center gap-2 rounded-full bg-bg-card px-4 py-sm">
        <CheckCircleIcon size={18} color={green} />
        <Text className="font-sans-semibold text-label-m text-text-primary">
          {`${answered} answered ${answered === 1 ? "prayer" : "prayers"}`}
        </Text>
      </View>

      {books ? <Text className="text-center font-sans text-caption text-text-on-dark">{books}</Text> : null}
      <Text className="text-center font-sans text-caption text-text-on-dark">{footer}</Text>
    </View>
  );
}
