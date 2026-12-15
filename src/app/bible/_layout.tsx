import { Stack } from "expo-router";

// bible stack layout
export default function Layout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="share" options={{ presentation: "modal" }} />
    </Stack>
  );
}
