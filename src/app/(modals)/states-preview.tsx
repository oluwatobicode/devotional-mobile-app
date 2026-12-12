import { router } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { ScreenView } from "@/components/Screen";
import {
  CircleDetailSkeleton,
  CirclesSkeleton,
  LibrarySkeleton,
  TodaySkeleton,
  YouSkeleton,
} from "@/components/states/skeletons";
import { useSync } from "@/stores/sync";

const skeletons = {
  Today: TodaySkeleton,
  Library: LibrarySkeleton,
  Circles: CirclesSkeleton,
  "Circle detail": CircleDetailSkeleton,
  You: YouSkeleton,
};

/**
 * Dev-only page to look at the Figma "11 · States" screens that real data rarely triggers.
 * Open it with router.push("/states-preview") (or the URL lambapp:///states-preview).
 */
export default function StatesPreview() {
  const [skeleton, setSkeleton] = useState<keyof typeof skeletons | null>(null);

  // Tap anywhere on a skeleton to go back to the list.
  if (skeleton) {
    const Skeleton = skeletons[skeleton];
    return (
      <Pressable className="flex-1" onPress={() => setSkeleton(null)} accessibilityLabel="Close preview">
        <Skeleton />
      </Pressable>
    );
  }

  // Pretends offline activity is uploading: pill on Circles, then the toast on any tab.
  const fakeSync = () => {
    useSync.getState().startSync();
    setTimeout(() => useSync.getState().finishSync(3, { label: "View", href: "/circles" }), 2500);
    router.replace("/circles");
  };

  if (!__DEV__) return null;

  return (
    <ScreenView footer={<Button label="Close" variant="secondary" onPress={() => router.back()} />}>
      <Text className="font-display text-display-l text-text-primary">States</Text>
      <Text className="font-sans-semibold text-overline uppercase text-text-secondary">Loading skeletons</Text>
      <View className="gap-sm">
        {Object.keys(skeletons).map((name) => (
          <Button key={name} label={name} variant="secondary" onPress={() => setSkeleton(name as keyof typeof skeletons)} />
        ))}
      </View>
      <Text className="font-sans-semibold text-overline uppercase text-text-secondary">Screens</Text>
      <Button label="Offline (11.2)" variant="secondary" onPress={() => router.push("/offline")} />
      <Button label="Force update (11.20)" variant="secondary" onPress={() => router.push("/force-update")} />
      <Button label="Maintenance (11.21)" variant="secondary" onPress={() => router.push("/maintenance")} />
      <Button label="Fake a sync (11.15)" onPress={fakeSync} />
    </ScreenView>
  );
}
