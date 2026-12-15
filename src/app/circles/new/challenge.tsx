import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Text } from "react-native";

import { Button } from "@/components/Button";
import { ChallengePicker } from "@/components/circles/ChallengePicker";
import { StepHeader } from "@/components/circles/StepHeader";
import { ScreenView } from "@/components/Screen";
import { CIRCLE_TYPES, findChallenge, startChallenge } from "@/lib/circles";
import { useCircles } from "@/stores/circles";

// pick challenge page
export default function PickChallengeScreen() {
  const params = useLocalSearchParams<{ name: string; type: string; challenge?: string }>();
  const createCircle = useCircles((s) => s.createCircle);
  const [picked, setPicked] = useState<string | null>(
    params.challenge && findChallenge(params.challenge) ? params.challenge : "prayer-21",
  );
  const [minutes, setMinutes] = useState(findChallenge(params.challenge ?? "")?.minutes ?? 30);

  const type = CIRCLE_TYPES.find((t) => t.id === params.type)?.id ?? "family";

  // create the circle
  const next = () => {
    const template = picked ? findChallenge(picked) : undefined;
    const circle = createCircle({
      name: params.name || "My circle",
      type,
      challenge: template ? startChallenge(template, minutes) : null,
    });
    router.replace({ pathname: "/circles/[id]/invite", params: { id: circle.id, step: "new" } });
  };

  return (
    <ScreenView footer={<Button label="Next" onPress={next} />}>
      <StepHeader step={2} />
      <Text accessibilityRole="header" className="font-display text-display-l text-text-primary">
        Pick a challenge
      </Text>
      <Text className="font-sans text-body-m text-text-secondary">Optional. You can always add one later.</Text>
      <ChallengePicker value={picked} onChange={setPicked} minutes={minutes} onMinutesChange={setMinutes} />
    </ScreenView>
  );
}
