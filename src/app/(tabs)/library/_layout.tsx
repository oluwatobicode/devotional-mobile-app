import { Stack } from "expo-router";

// library stack layout
export default function Layout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" options={{ animation: "none" }} />
      <Stack.Screen name="sermons" options={{ animation: "none" }} />
      <Stack.Screen name="prayers" options={{ animation: "none" }} />
      <Stack.Screen name="bible" />
    </Stack>
  );
}
