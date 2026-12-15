import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, Text } from "react-native";

import { Button } from "@/components/Button";
import { ChallengePicker } from "@/components/circles/ChallengePicker";
import { StepHeader } from "@/components/circles/StepHeader";
import { ScreenView } from "@/components/Screen";
import { useChallenges } from "@/hooks/catalog/useCatalog";
import { useCreateCircle } from "@/hooks/circles/useCircles";
import { apiMessage } from "@/lib/apiMessage";
import { CIRCLE_TYPES, findChallenge, startChallenge } from "@/lib/circles";

// pick challenge page
export default function PickChallengeScreen() {
  const params = useLocalSearchParams<{ name: string; type: string; challenge?: string }>();
  const challenges = useChallenges();
  const createCircle = useCreateCircle();
  const [picked, setPicked] = useState<string | null>(
    params.challenge && findChallenge(params.challenge, challenges) ? params.challenge : "prayer-21",
  );
  const [minutes, setMinutes] = useState(findChallenge(params.challenge ?? "", challenges)?.minutes ?? 30);

  const type = CIRCLE_TYPES.find((t) => t.id === params.type)?.id ?? "family";

  // create the circle
  const next = () => {
    const template = picked ? findChallenge(picked, challenges) : undefined;
    createCircle.mutate(
      { name: params.name || "My circle", type, challenge: template ? startChallenge(template, minutes) : null },
      {
        onSuccess: (circle) =>
          router.replace({ pathname: "/circles/[id]/invite", params: { id: circle.id, step: "new" } }),
        onError: (error) => Alert.alert("Couldn't start the circle", apiMessage(error)),
      },
    );
  };

  return (
    <ScreenView footer={<Button label="Next" loading={createCircle.isPending} onPress={next} />}>
      <StepHeader step={2} />
      <Text accessibilityRole="header" className="font-display text-display-l text-text-primary">
        Pick a challenge
      </Text>
      <Text className="font-sans text-body-m text-text-secondary">Optional. You can always add one later.</Text>
      <ChallengePicker value={picked} onChange={setPicked} minutes={minutes} onMinutesChange={setMinutes} />
    </ScreenView>
  );
}
