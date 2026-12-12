import { Book2Icon } from "@solar-icons/react-native/linear/book-2";
import { ShieldCheckIcon } from "@solar-icons/react-native/linear/shield-check";
import { router } from "expo-router";
import { Text, View } from "react-native";

import { Button } from "@/components/Button";
import { Headline } from "@/components/Headline";
import { Lamb } from "@/components/Lamb";
import { ModalHeader } from "@/components/ModalHeader";
import { ScreenView } from "@/components/Screen";
import { SpeechBubble } from "@/components/SpeechBubble";
import { TextLink } from "@/components/TextLink";
import { StreakPill } from "@/components/today/StreakPill";
import today from "@/data/today.json";
import { useThemeColor } from "@/hooks/useThemeColor";
import { graceDaysLeft, streakLength } from "@/lib/progress";
import { chapterHref } from "@/lib/bible";
import { useBible } from "@/stores/bible";
import { usePreferences } from "@/stores/preferences";
import { useProgress } from "@/stores/progress";

// Figma 2.6 · Missed a day. Today opens this after spending a grace day on yesterday.
export default function MissedDayScreen() {
  const plan = usePreferences((s) => s.tracks);
  const done = useProgress((s) => s.done);
  const graceUsed = useProgress((s) => s.graceUsed);
  const ink = useThemeColor("text-primary");

  const now = new Date();
  const streak = streakLength({ done, plan, graceUsed }, now);
  const left = graceDaysLeft(graceUsed, now);
  const leftText = `${left} grace ${left === 1 ? "day" : "days"} left`;
  const verse = today.missedDayVerse;

  return (
    <ScreenView
      footer={
        <>
          <Button
            label="Start today's reading"
            icon={Book2Icon}
            onPress={() => router.replace(chapterHref(useBible.getState().current))}
          />
          <Text className="text-center">
            <TextLink tone="ink" size={14} onPress={() => router.back()}>
              Remind me later
            </TextLink>
          </Text>
        </>
      }
    >
      <ModalHeader />

      <View className="items-end pl-[73px]">
        <SpeechBubble>We missed you yesterday!</SpeechBubble>
      </View>

      <View className="items-center">
        <Lamb pose="oops" height={179} decorative />
      </View>

      <Headline highlight="safe" className="text-center">
        Your streak is
      </Headline>
      <Text className="text-center font-sans text-[15px] leading-[22.5px] text-text-secondary">
        {`We used 1 grace day to cover yesterday. You have ${left} left this month.`}
      </Text>

      <View className="flex-row justify-center gap-sm">
        <StreakPill days={streak} size="m" />
        <View className="h-[38px] flex-row items-center gap-xs rounded-full bg-bg-muted px-4">
          <ShieldCheckIcon size={18} color={ink} />
          <Text className="font-sans-semibold text-[14px] text-text-primary">{leftText}</Text>
        </View>
      </View>

      <Text className="text-center font-sans text-[13px] leading-[19.5px] text-text-secondary">
        {`“${verse.text}” — ${verse.ref} (KJV)`}
      </Text>
    </ScreenView>
  );
}
