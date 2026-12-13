import { Stack } from "expo-router";

export default function Layout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* "God answered!" covers the whole screen, with a ✕ to close (Figma 5.6). */}
      <Stack.Screen name="answered/[id]" options={{ presentation: "fullScreenModal" }} />
    </Stack>
  );
}
