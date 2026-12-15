import { Stack } from "expo-router";

// prayer stack layout
export default function Layout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="answered/[id]" options={{ presentation: "fullScreenModal" }} />
    </Stack>
  );
}
