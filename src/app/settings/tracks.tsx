import { router } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";

import { Button } from "@/components/Button";
import { CenterHeader } from "@/components/CenterHeader";
import { ScreenView } from "@/components/Screen";
import { TrackCard } from "@/components/TrackCard";
import tracks from "@/data/tracks.json";
import type { TrackId } from "@/data/types";
import { usePreferences } from "@/stores/preferences";

// Settings › My tracks. Same cards as onboarding (Figma 1.4).
export default function TracksScreen() {
  const saved = usePreferences((s) => s.tracks);
  const quietTime = usePreferences((s) => s.quietTime);
  const setPlan = usePreferences((s) => s.setPlan);
  // Edit a copy; only Save changes the daily plan.
  const [draft, setDraft] = useState<TrackId[]>(saved);

  const toggle = (id: TrackId) =>
    setDraft(draft.includes(id) ? draft.filter((t) => t !== id) : [...draft, id]);

  const save = () => {
    setPlan(draft, quietTime);
    router.back();
  };

  return (
    <ScreenView footer={<Button label="Save" onPress={save} disabled={draft.length === 0} />}>
      <CenterHeader title="My tracks" tone="soft" />
      <Text className="font-sans text-body-m text-text-secondary">
        These make up your daily plan on Today. A day counts for your streak when all of them are done.
      </Text>
      <View className="gap-[10px]">
        {tracks.map((track) => (
          <TrackCard
            key={track.id}
            track={track}
            selected={draft.includes(track.id as TrackId)}
            onPress={() => toggle(track.id as TrackId)}
          />
        ))}
      </View>
      {draft.length === 0 ? (
        <Text className="font-sans text-caption text-accent-rose">Pick at least one track.</Text>
      ) : null}
    </ScreenView>
  );
}
