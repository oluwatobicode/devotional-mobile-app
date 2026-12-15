import { ChatRoundLineIcon } from "@solar-icons/react-native/linear/chat-round-line";
import { CloseCircleIcon } from "@solar-icons/react-native/linear/close-circle";
import { HeartIcon } from "@solar-icons/react-native/linear/heart";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/Button";
import { CircleMissing } from "@/components/circles/CircleMissing";
import { MemberAvatar } from "@/components/circles/MemberAvatar";
import { Lamb } from "@/components/Lamb";
import { StreakPill } from "@/components/today/StreakPill";
import { useThemeColor } from "@/hooks/useThemeColor";
import { partnerOf } from "@/lib/circles";
import { useCircle, useCircles, useThanked } from "@/stores/circles";

// stood in the gap page
export default function StoodInTheGapScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const circle = useCircle(id);
  const thankPartner = useCircles((s) => s.thankPartner);
  const thanked = useThanked(circle);
  const insets = useSafeAreaInsets();
  const white = useThemeColor("text-on-dark");
  const purple = useThemeColor("chip-purple-text");

  const partner = circle ? partnerOf(circle) : undefined;
  const cover = circle?.partner?.stoodInGap;
  if (!circle || !partner || !circle.partner || !cover) return <CircleMissing />;

  // thank the partner
  const sayThanks = () => {
    if (!thanked) thankPartner(circle.id, cover.date);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.back();
  };

  return (
    <View className="flex-1 bg-track-sermon" style={{ paddingTop: insets.top + 14 }}>
      <View className="flex-row justify-end px-xl">
        <Pressable onPress={() => router.back()} hitSlop={12} accessibilityRole="button" accessibilityLabel="Close">
          <CloseCircleIcon size={26} color={white} />
        </Pressable>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="items-center gap-md px-xl pb-xl">
        <View className="flex-row items-end">
          <Lamb pose="happy" height={170} decorative />
          <View className="-ml-8 mb-4 rounded-full border-4 border-text-on-dark">
            <MemberAvatar name={partner.name} color="prayer" size={68} />
          </View>
        </View>
        <Text accessibilityRole="header" className="text-center font-display text-[30px] leading-[34px] text-text-on-dark">
          {partner.name} stood in the gap for you!
        </Text>
        <Text className="text-center font-sans text-[15px] leading-[22px] text-alpha-white-85">
          {partner.name} prayed for you, so your shared streak is safe.
        </Text>
        <StreakPill days={circle.partner.streak} size="l" format="streak" />
        {cover.note ? (
          <View className="w-full gap-xs rounded-md bg-bg-card p-md">
            <View className="flex-row items-center gap-xs">
              <ChatRoundLineIcon size={16} color={purple} />
              <Text className="font-sans-semibold text-[13px] text-chip-purple-text">{partner.name}&apos;s note</Text>
            </View>
            <Text className="font-sans text-[16px] leading-[23px] text-text-primary">
              “{cover.note}”
            </Text>
          </View>
        ) : null}
      </ScrollView>

      <View className="items-center gap-lg px-xl" style={{ paddingBottom: Math.max(insets.bottom, 24) }}>
        <Button label="Say thank you" variant="prayer" icon={HeartIcon} onPress={sayThanks} />
        <Text
          onPress={() => {
            router.back();
            router.push("/prayer/session");
          }}
          accessibilityRole="link"
          suppressHighlighting
          className="font-sans-semibold text-[14px] text-text-on-dark underline"
        >
          Pray for {partner.name} too
        </Text>
      </View>
    </View>
  );
}
