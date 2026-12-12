import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Text } from "react-native";

import { Button } from "@/components/Button";
import { CenterHeader } from "@/components/CenterHeader";
import { ChallengePicker } from "@/components/circles/ChallengePicker";
import { CircleMissing } from "@/components/circles/CircleMissing";
import { ScreenView } from "@/components/Screen";
import { findChallenge, startChallenge } from "@/lib/circles";
import { useCircle, useCircles } from "@/stores/circles";

// "Challenge · change" from Circle settings. Same picker as 7.2.
export default function ChangeChallengeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const circle = useCircle(id);
  const setChallenge = useCircles((s) => s.setChallenge);
  const [picked, setPicked] = useState<string | null>(circle?.challenge?.id ?? null);
  const [minutes, setMinutes] = useState(circle?.challenge?.minutes ?? 30);

  if (!circle) return <CircleMissing />;

  const save = () => {
    const template = picked ? findChallenge(picked) : undefined;
    // Same challenge, new minutes: keep the start day. A different one starts again at day 1.
    if (template && circle.challenge?.id === template.id) {
      const restarted = startChallenge(template, minutes, circle.challenge.label);
      setChallenge(circle.id, { ...restarted, startedOn: circle.challenge.startedOn });
    } else {
      setChallenge(circle.id, template ? startChallenge(template, minutes) : null);
    }
    router.back();
  };

  return (
    <ScreenView footer={<Button label="Save" onPress={save} />}>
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
