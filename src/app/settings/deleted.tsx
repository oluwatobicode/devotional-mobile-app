import { useLocalSearchParams } from "expo-router";
import { useEffect } from "react";
import { BackHandler, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { Lamb } from "@/components/Lamb";
import { ScreenView } from "@/components/Screen";
import { finishAccountDeletion as finish } from "@/lib/account";

// Figma 8.12 · Account deleted
export default function AccountDeletedScreen() {
  const { name } = useLocalSearchParams<{ name?: string }>();

  // Android back button: there's nothing to go back to, so finish instead.
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      finish();
      return true;
    });
    return () => sub.remove();
  }, []);

  return (
    <ScreenView footer={<Button label="Done" onPress={finish} />}>
      <View className="mt-xl items-center">
        {/* Figma uses "Lamb · Big tears"; closest pose we have is "oops". */}
        <Lamb pose="oops" height={200} decorative />
      </View>
      <Text accessibilityRole="header" className="text-center font-display text-display-l text-text-primary">
        Account deleted
      </Text>
      <Text className="text-center font-sans text-body-m text-text-secondary">
        {`We'll miss you${name ? `, ${name}` : ""}. Your data is gone from Lamba. If you ever come back, Lamb will be right here.`}
      </Text>
      <View className="gap-xs rounded-md bg-chip-green-bg px-4 py-md">
        <Text className="font-scripture text-[15px] leading-[25px] text-text-primary">
          {`"The LORD bless thee, and keep thee: the LORD make his face shine upon thee, and be gracious unto thee."`}
        </Text>
        <Text className="font-sans-semibold text-caption text-chip-green-text">Numbers 6:24–25 (KJV)</Text>
      </View>
    </ScreenView>
  );
}
