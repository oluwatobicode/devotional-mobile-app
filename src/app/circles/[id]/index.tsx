import { PlayIcon } from "@solar-icons/react-native/bold/play";
import { router, useLocalSearchParams } from "expo-router";

import { Button } from "@/components/Button";
import { ChurchCircleView } from "@/components/circles/ChurchCircleView";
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
// family / friends → 6.2 board, church-wide → 6.3 totals, partner → 6.6 challenge.
export default function CircleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const circle = useCircle(id);
  const online = useIsOnline();
  // Skeleton (Figma 11.6) until circles have loaded, so we don't flash "circle not found".
  const ready = useHydrated(useCircles);

  if (!ready) return <CircleDetailSkeleton />;
  if (!circle) return <CircleMissing />;

  const title =
    circle.type === "church" ? "Church-wide circle" : circle.type === "partner" ? "Prayer challenge" : circle.name;
  // Church and partner circles are about praying today, so they end with a big prayer button.
  const showPray = (circle.type === "church" || circle.type === "partner") && circle.challenge;

  return (
    <ScreenView
      footer={
        showPray ? (
          <Button
            label="Start today's prayer"
            variant={circle.type === "church" ? "prayer" : "primary"}
            icon={circle.type === "partner" ? PlayIcon : undefined}
            onPress={() => router.push("/prayer/session")}
          />
        ) : null
      }
    >
      <CircleTopBar circle={circle} title={title} />
      {/* Figma 11.14: offline, the board may be stale. */}
      {online ? null : <BoardOfflineBanner />}
      {circle.type === "church" ? (
        <ChurchCircleView circle={circle} />
      ) : circle.type === "partner" ? (
        <PartnerChallengeView circle={circle} />
      ) : (
        <FamilyCircleView circle={circle} />
      )}
    </ScreenView>
  );
}
