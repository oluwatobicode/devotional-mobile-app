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
import { useCircleDetail } from "@/hooks/circles/useCircles";
import { useHydrated } from "@/hooks/useHydrated";
import { useIsOnline } from "@/hooks/useIsOnline";
import { useCircles } from "@/stores/circles";

// circle page
export default function CircleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { circle, isLoading } = useCircleDetail(id);
  const online = useIsOnline();
  const ready = useHydrated(useCircles);

  if (!ready || (!circle && isLoading)) return <CircleDetailSkeleton />;
  if (!circle) return <CircleMissing />;

  const title = circle.type === "partner" ? "Prayer challenge" : circle.name;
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
      {online ? null : <BoardOfflineBanner />}
      {circle.type === "partner" ? (
        <PartnerChallengeView circle={circle} />
      ) : (
        <FamilyCircleView circle={circle} />
      )}
    </ScreenView>
  );
}
