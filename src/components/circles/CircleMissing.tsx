import { router } from "expo-router";
import { Text, View } from "react-native";

import { Button } from "@/components/Button";
import { CenterHeader } from "@/components/CenterHeader";
import { Lamb } from "@/components/Lamb";
import { ScreenView } from "@/components/Screen";

/** Shown when a link points at a circle you are no longer in (left or deleted). */
export function CircleMissing() {
  return (
    <ScreenView footer={<Button label="Back to Circles" onPress={() => router.navigate("/circles")} />}>
      <CenterHeader title="Circle" tone="soft" />
      <View className="items-center gap-sm pt-xl">
        <Lamb pose="oops" height={140} decorative />
        <Text className="text-center font-display-bold text-heading-m text-text-primary">
          {"You're not in this circle"}
        </Text>
        <Text className="text-center font-sans text-body-m text-text-secondary">
          It may have been deleted, or you left it. Ask the owner for a fresh invite code to join again.
        </Text>
      </View>
    </ScreenView>
  );
}
