import { AltArrowRightIcon } from "@solar-icons/react-native/linear/alt-arrow-right";
import { Pressable, Text, View } from "react-native";

import { useThemeColor } from "@/hooks/useThemeColor";

type Challenge = { title: string; day: number; partner: string; partnerDoneToday: boolean };

/** A circle challenge you are part of (Figma "Track card · Partner challenge"). */
export function ChallengeCard({ challenge, onPress }: { challenge: Challenge; onPress: () => void }) {
  const onDark = useThemeColor("text-on-dark");
  const subtitle = challenge.partnerDoneToday
    ? `Day ${challenge.day} · ${challenge.partner} already prayed today`
    : `Day ${challenge.day} · pray together with ${challenge.partner}`;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${challenge.title}. ${subtitle}`}
      className="min-h-[70px] flex-row items-center gap-md rounded-md bg-brand-ink px-[14px] py-[14px] active:opacity-80"
    >
      <View className="size-[42px] items-center justify-center rounded-full bg-track-sermon">
        <Text className="font-sans-bold text-[17px] text-text-on-fill">
          {challenge.partner.charAt(0)}
        </Text>
      </View>
      <View className="flex-1 gap-0.5">
        <Text className="font-sans-semibold text-[16px] text-text-on-dark">{challenge.title}</Text>
        <Text className="font-sans text-caption text-alpha-white-70">{subtitle}</Text>
      </View>
      <AltArrowRightIcon size={18} color={onDark} />
    </Pressable>
  );
}
