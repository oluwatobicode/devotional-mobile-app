import { PlayIcon } from "@solar-icons/react-native/bold/play";
import { router, useLocalSearchParams } from "expo-router";

import { Button } from "@/components/Button";
import { CircleMissing } from "@/components/circles/CircleMissing";
import { CircleTopBar } from "@/components/circles/CircleTopBar";
import { FamilyCircleView } from "@/components/circles/FamilyCircleView";
import { PartnerChallengeView } from "@/components/circles/PartnerChallengeView";
import { ScreenView } from "@/components/Screen";
import { BoardOfflineBanner } from "@/components/states/Offline";
import { CircleDetailSkeleton } from "@/components/states/skeletons";
import { useHydrated } from "@/hooks/useHydrated";
import { useIsOnline } from "@/hooks/useIsOnline";
import { useCircle, useCircles } from "@/stores/circles";

// One circle. The layout depends on the type:
// family / friends → 6.2 board, partner → 6.6 challenge.
export default function CircleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const circle = useCircle(id);
  const online = useIsOnline();
  // Skeleton (Figma 11.6) until circles have loaded, so we don't flash "circle not found".
  const ready = useHydrated(useCircles);

  if (!ready) return <CircleDetailSkeleton />;
  if (!circle) return <CircleMissing />;

  const title = circle.type === "partner" ? "Prayer challenge" : circle.name;
  // Partner circles are about praying today, so they end with a big prayer button.
  const showPray = circle.type === "partner" && circle.challenge;

  return (
    <ScreenView
      footer={
        showPray ? (
          <Button
            label="Start today's prayer"
            icon={PlayIcon}
            onPress={() => router.push("/prayer/session")}
          />
        ) : null
      }
    >
      <CircleTopBar circle={circle} title={title} />
      {/* Figma 11.14: offline, the board may be stale. */}
      {online ? null : <BoardOfflineBanner />}
      {circle.type === "partner" ? (
        <PartnerChallengeView circle={circle} />
      ) : (
        <FamilyCircleView circle={circle} />
      )}
    </ScreenView>
  );
}
