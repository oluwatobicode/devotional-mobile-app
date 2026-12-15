import { Stack } from "expo-router";

export const unstable_settings = {
  anchor: "welcome",
};

// onboarding stack layout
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
