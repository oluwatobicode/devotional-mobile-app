import { router, Stack } from "expo-router";
import { useEffect } from "react";

import { useAuth } from "@/stores/auth";

export const unstable_settings = {
  anchor: "welcome",
};

// onboarding stack layout
export default function OnboardingLayout() {
  const suspended = useAuth((s) => s.suspended !== null);

  useEffect(() => {
    if (suspended) router.navigate("/sign-in");
  }, [suspended]);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="welcome" />
      <Stack.Screen name="name" />
      <Stack.Screen name="what-to-grow" />
      <Stack.Screen name="quiet-time" />
    </Stack>
  );
}
