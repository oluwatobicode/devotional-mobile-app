import { Stack } from "expo-router";

export default function Layout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* After deleting the account there is nothing to go back to. */}
      <Stack.Screen name="deleted" options={{ gestureEnabled: false }} />
      {/* Monthly recap and Year in review close with ✕, so they slide up like modals. */}
      <Stack.Screen name="recap" options={{ presentation: "fullScreenModal" }} />
      <Stack.Screen name="year" options={{ presentation: "fullScreenModal", animation: "fade" }} />
    </Stack>
  );
}
