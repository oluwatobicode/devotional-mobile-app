import { Stack } from "expo-router";

// settings layout
export default function Layout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="deleted" options={{ gestureEnabled: false }} />
      <Stack.Screen name="recap" options={{ presentation: "fullScreenModal" }} />
      <Stack.Screen name="year" options={{ presentation: "fullScreenModal", animation: "fade" }} />
    </Stack>
  );
}
