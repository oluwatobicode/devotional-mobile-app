import { MedalRibbonIcon } from "@solar-icons/react-native/linear/medal-ribbon";
import { router, useLocalSearchParams } from "expo-router";
import * as Sharing from "expo-sharing";
import { type ComponentRef, useRef, useState } from "react";
import { Alert, Text, View } from "react-native";
import { captureRef } from "react-native-view-shot";

import { Button } from "@/components/Button";
import { Lamb } from "@/components/Lamb";
import { ModalHeader } from "@/components/ModalHeader";
import { ScreenView } from "@/components/Screen";
import { TextLink } from "@/components/TextLink";
import { StoryCard } from "@/components/milestone/StoryCard";
import { useThemeColor } from "@/hooks/useThemeColor";
import { countRead } from "@/lib/bible";
import { formatMinutes } from "@/lib/duration";
import { useAuth } from "@/stores/auth";
import { useBible } from "@/stores/bible";
import { isMilestone, type Milestone } from "@/stores/milestones";
import { usePrayer } from "@/stores/prayer";
import { useProgress } from "@/stores/progress";

const LAMB_HEIGHT = 210;

/** What each milestone says (Figma 2.13 · 7 days, 2.14 · 30 days, 2.15 · 100 days). */
const COPY: Record<Milestone, { body: (name: string) => string; badge: string; verse?: { text: string; ref: string } }> = {
  7: {
    body: (name) => `A whole week with God, ${name}. Lamb is throwing a party.`,
    badge: "New badge: 7-day streak",
  },
  30: {
    body: () => "30 days in a row. Reading, praying, showing up. That is a habit now.",
    badge: "New badge: 30-day streak",
    verse: { text: "Let us not be weary in well doing.", ref: "Galatians 6:9" },
  },
  100: {
    body: () => "100 days with God. Every one of them was grace.",
    badge: "New badge: 100 days",
    verse: { text: "Thy word is a lamp unto my feet, and a light unto my path.", ref: "Psalm 119:105" },
  },
};

// Figma 2.13–2.15 · Streak milestone. Opened from Full day's "Finish" with ?days=7|30|100.
export default function StreakMilestoneScreen() {
  const params = useLocalSearchParams<{ days?: string }>();
  const parsed = Number(params.days);
  const days: Milestone = isMilestone(parsed) ? parsed : 7;
  const copy = COPY[days];

  const user = useAuth((s) => s.user);
  const read = useBible((s) => s.read);
  const sessions = usePrayer((s) => s.sessions);
  const done = useProgress((s) => s.done);
  const purple = useThemeColor("chip-purple-text");

  const firstName = user?.name.split(" ")[0] || "friend";

  // Numbers for the story card.
  const prayerMinutes = sessions.reduce((sum, s) => sum + s.minutes, 0);
  const prayer = prayerMinutes >= 60 ? `${Math.round(prayerMinutes / 60)} hrs` : formatMinutes(prayerMinutes);
  const sermons = Object.values(done).filter((list) => list.includes("sermons")).length;
  const footer = [firstName, user?.campus, "lamba.app"].filter(Boolean).join(" · ");

  // ── Share ─────────────────────────────────────────────────────────────────
  // Take a picture of the (hidden) story card, then open the phone's share sheet with it.
  const cardRef = useRef<ComponentRef<typeof View>>(null);
  const [sharing, setSharing] = useState(false);
  const share = async () => {
    setSharing(true);
    try {
      const uri = await captureRef(cardRef, { format: "png", result: "tmpfile" });
      if (!(await Sharing.isAvailableAsync())) {
        Alert.alert("Sharing isn't available on this device");
        return;
      }
      await Sharing.shareAsync(uri, { mimeType: "image/png", UTI: "public.png", dialogTitle: "Share my streak" });
    } catch {
      Alert.alert("Couldn't share right now", "Please try again in a moment.");
    } finally {
      setSharing(false);
    }
  };

  return (
    <ScreenView
      footer={
        <>
          <Button label="Share my streak" onPress={share} loading={sharing} />
          <Text className="text-center">
            <TextLink size={14} onPress={() => router.back()}>
              Keep going
            </TextLink>
          </Text>
        </>
      }
    >
      <ModalHeader />

      <View className="items-center gap-[12px]">
        <MilestoneLamb days={days} />

        <Text className="font-display text-[96px] leading-[94px] tracking-[-1.92px] text-brand-green">
          {days}
        </Text>
        <Text accessibilityRole="header" className="font-display-bold text-heading-m text-text-primary">
          day streak!
        </Text>
        <Text className="text-center font-sans text-body-m text-text-secondary">{copy.body(firstName)}</Text>

        <View className="flex-row items-center gap-[4px] rounded-full bg-chip-purple-bg px-sm py-[4px]">
          <MedalRibbonIcon size={14} color={purple} />
          <Text className="font-sans-semibold text-caption text-chip-purple-text">{copy.badge}</Text>
        </View>

        {copy.verse ? (
          <View className="w-full items-center gap-[4px] rounded-[18px] bg-bg-card px-[16px] py-[12px]">
            <Text className="text-center font-scripture text-[15px] leading-[25.5px] text-text-primary">
              {`"${copy.verse.text}"`}
            </Text>
            <Text className="font-sans text-caption text-text-secondary">{`${copy.verse.ref} (KJV)`}</Text>
          </View>
        ) : null}
      </View>

      {/* The story card lives far off-screen: it only exists to be photographed by `share`. */}
      <View pointerEvents="none" style={{ position: "absolute", left: -10000, top: 0 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <StoryCard
          ref={cardRef}
          days={days}
          chapters={countRead(read)}
          prayer={prayer}
          sermons={sermons}
          footer={footer}
        />
      </View>
    </ScreenView>
  );
}

/** 7 days: party. 30: too cool. 100: at the cross. */
function MilestoneLamb({ days }: { days: Milestone }) {
  const pose = days === 30 ? "too-cool" : days === 100 ? "at-the-cross" : "party";
  return <Lamb pose={pose} height={LAMB_HEIGHT} decorative />;
}
