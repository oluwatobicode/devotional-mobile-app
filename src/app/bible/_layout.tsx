import { Stack } from "expo-router";

export default function Layout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* "Share verse" slides up over the reader, like a sheet (Figma 3.9 has a close ✕). */}
      <Stack.Screen name="share" options={{ presentation: "modal" }} />
    </Stack>
  );
}
