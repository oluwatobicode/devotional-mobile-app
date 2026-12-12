import { router } from "expo-router";
import { Text, View } from "react-native";

import { Button } from "@/components/Button";
import { Headline } from "@/components/Headline";
import { LambSays } from "@/components/LambSays";
import { ScreenView } from "@/components/Screen";
import { TopBar } from "@/components/TopBar";
import { TrackCard } from "@/components/TrackCard";
import tracks from "@/data/tracks.json";
import type { TrackId } from "@/data/types";
import { useOnboarding } from "@/stores/onboarding";

// Figma 1.4 · Pick what you love
export default function WhatToGrowScreen() {
  const selected = useOnboarding((s) => s.tracks);
  const toggleTrack = useOnboarding((s) => s.toggleTrack);

  return (
    <ScreenView
      footer={
        <Button
          label="Continue"
          disabled={selected.length === 0}
          onPress={() => router.push("/quiet-time")}
        />
      }
    >
      <TopBar step={2} />

      <View className="mt-lg">
        <LambSays pose="hello">Start small. You can add more later.</LambSays>
      </View>

      <Headline highlight="grow in">Pick what you want to</Headline>
      <Text className="-mt-xs font-sans text-body-m text-text-secondary">
        Your streak only counts what you pick.
      </Text>

      <View className="mt-xs gap-md">
        {tracks.map((track) => {
          const id = track.id as TrackId;
          return (
            <TrackCard
              key={id}
              track={track}
              selected={selected.includes(id)}
              onPress={() => toggleTrack(id)}
            />
          );
        })}
      </View>
    </ScreenView>
  );
}
