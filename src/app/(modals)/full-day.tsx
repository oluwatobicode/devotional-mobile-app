import { CheckCircleIcon } from "@solar-icons/react-native/bold/check-circle";
import { Image } from "expo-image";
import { router } from "expo-router";
import { Text, View } from "react-native";

import { Button } from "@/components/Button";
import { Lamb } from "@/components/Lamb";
import { ModalHeader } from "@/components/ModalHeader";
import { ScreenView } from "@/components/Screen";
import { SpeechBubble } from "@/components/SpeechBubble";
import { StreakPill } from "@/components/today/StreakPill";
import today from "@/data/today.json";
import tracks from "@/data/tracks.json";
import type { TrackId } from "@/data/types";
import { useThemeColor } from "@/hooks/useThemeColor";
import { chapterName } from "@/lib/bible";
import { dayKey } from "@/lib/dates";
import { formatMinutes } from "@/lib/duration";
import { getSermon } from "@/lib/sermons";
import { streakLength } from "@/lib/progress";
import { useBible } from "@/stores/bible";
import { claimMilestone, claimWidgetOffer } from "@/stores/milestones";
import { usePrayer } from "@/stores/prayer";
import { usePreferences } from "@/stores/preferences";
import { useSermons } from "@/stores/sermons";
import { useProgress } from "@/stores/progress";

const LAMB_HEIGHT = 218;

// Figma 2.2 · Full day! Opens from Today when the last task in the plan is done.
export default function FullDayScreen() {
  const plan = usePreferences((s) => s.tracks);
  const done = useProgress((s) => s.done);
  const graceUsed = useProgress((s) => s.graceUsed);
  const green = useThemeColor("brand-green-fill");
  const sessions = usePrayer((s) => s.sessions);
  const lastRead = useBible((s) => s.lastRead);
  const lastWatched = useSermons((s) => s.lastWatched);

  const now = new Date();
  const streak = streakLength({ done, plan, graceUsed }, now);
  const doneToday = done[dayKey(now)] ?? [];
  const finished = tracks.map((t) => t.id as TrackId).filter((id) => doneToday.includes(id));
  const verse = today.fullDayVerse;

  // "Prayed 20 min · 3 prayer points", from today's prayer sessions.
  const prayedToday = sessions.filter((s) => s.date === dayKey(now));
  const labelOf = (id: TrackId) => {
    if (id === "bible" && lastRead && dayKey(new Date(lastRead.at)) === dayKey(now)) {
      return `Read ${chapterName(lastRead)}`;
    }
    const watchedSermon = getSermon(lastWatched?.id);
    if (id === "sermons" && watchedSermon && lastWatched && dayKey(new Date(lastWatched.at)) === dayKey(now)) {
      return `Watched ${watchedSermon.title}`;
    }
    if (id !== "prayer" || prayedToday.length === 0) return today[id].doneLabel;
    const minutes = prayedToday.reduce((sum, s) => sum + s.minutes, 0);
    const points = prayedToday[prayedToday.length - 1].points;
    return `Prayed ${formatMinutes(minutes)} · ${points} prayer ${points === 1 ? "point" : "points"}`;
  };

  return (
    <ScreenView
      footer={
        <Button
          label="Finish"
          onPress={() => {
            // Just hit 7, 30 or 100 days for the first time? Celebrate instead of closing.
            const milestone = claimMilestone(streak);
            if (milestone) router.replace({ pathname: "/streak-milestone", params: { days: milestone } });
            else if (claimWidgetOffer()) router.replace("/widget-prompt");
            else router.back();
          }}
        />
      }
    >
      <ModalHeader title="Full day!" />

      {/* Hero: confetti behind, Lamb on a shadow, bubble top-right, streak below. */}
      <View className="items-center pt-[46px]">
        <Image
          source={require("@/assets/decor/confetti.svg")}
          style={{ position: "absolute", top: 2, left: -24, right: -24, aspectRatio: 390 / 360 }}
          contentFit="contain"
          accessible={false}
        />
        <View className="absolute right-0 top-[16px]">
          <SpeechBubble>Full day!</SpeechBubble>
        </View>
        <View className="items-center">
          <View className="absolute top-[206px] h-[18px] w-[180px] rounded-[9px] bg-border-default" />
          <Lamb pose="too-cool" height={LAMB_HEIGHT} decorative />
        </View>
        <View className="mt-[18px]">
          <StreakPill days={streak} size="l" format="streak" />
        </View>
      </View>

      <Text accessibilityRole="header" className="font-display-bold text-[20px] text-text-primary">
        Today you
      </Text>
      <View className="gap-2">
        {finished.map((id) => (
          <View key={id} className="h-[46px] flex-row items-center gap-sm rounded-[16px] bg-bg-muted px-[14px]">
            <CheckCircleIcon size={22} color={green} />
            <Text className="font-sans text-body-m text-text-primary">{labelOf(id)}</Text>
          </View>
        ))}
      </View>

      <Text className="font-sans text-[13px] leading-[19.5px] text-text-secondary">
        {`“${verse.text}” — ${verse.ref} (KJV)`}
      </Text>
    </ScreenView>
  );
}
