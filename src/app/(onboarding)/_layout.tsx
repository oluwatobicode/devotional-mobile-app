import { Stack } from "expo-router";

// Start onboarding on Welcome (otherwise the alphabetically first screen, "name", opens).
export const unstable_settings = {
  anchor: "welcome",
};

export default function OnboardingLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="welcome" />
      <Stack.Screen name="name" />
      <Stack.Screen name="what-to-grow" />
      <Stack.Screen name="quiet-time" />
    </Stack>
  );
}
