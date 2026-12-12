import { Stack } from "expo-router";

export default function Layout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* The Bible / Sermons / My prayers switcher swaps these in place, with no slide. */}
      <Stack.Screen name="index" options={{ animation: "none" }} />
      <Stack.Screen name="sermons" options={{ animation: "none" }} />
      <Stack.Screen name="prayers" options={{ animation: "none" }} />
      <Stack.Screen name="bible" />
    </Stack>
  );
}
