import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, Text } from "react-native";

import { Button } from "@/components/Button";
import { CenterHeader } from "@/components/CenterHeader";
import { ChallengePicker } from "@/components/circles/ChallengePicker";
import { CircleMissing } from "@/components/circles/CircleMissing";
import { ScreenView } from "@/components/Screen";
import { useChallenges } from "@/hooks/catalog/useCatalog";
import { useUpdateCircle } from "@/hooks/circles/useCircles";
import { apiMessage } from "@/lib/apiMessage";
import { findChallenge, startChallenge } from "@/lib/circles";
import { useCircle } from "@/stores/circles";

// change challenge page
export default function ChangeChallengeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const circle = useCircle(id);
  const challenges = useChallenges();
  const update = useUpdateCircle(id);
  const [picked, setPicked] = useState<string | null>(circle?.challenge?.id ?? null);
  const [minutes, setMinutes] = useState(circle?.challenge?.minutes ?? 30);

  if (!circle) return <CircleMissing />;

  // save the challenge
  const save = () => {
    const template = picked ? findChallenge(picked, challenges) : undefined;
    update.mutate(
      { challenge: template ? startChallenge(template, minutes) : null },
      {
        onSuccess: () => router.back(),
        onError: (error) => Alert.alert("Couldn't change it", apiMessage(error)),
      },
    );
  };

  return (
    <ScreenView footer={<Button label="Save" loading={update.isPending} onPress={save} />}>
      <CenterHeader title={circle.name} tone="soft" />
      <Text accessibilityRole="header" className="font-display text-display-l text-text-primary">
        Change challenge
      </Text>
      <Text className="font-sans text-body-m text-text-secondary">
        Picking a different challenge starts it again at day 1.
      </Text>
      <ChallengePicker value={picked} onChange={setPicked} minutes={minutes} onMinutesChange={setMinutes} />
    </ScreenView>
  );
}
