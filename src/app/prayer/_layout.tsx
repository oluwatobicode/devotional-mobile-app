import { Stack } from "expo-router";

export default function Layout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* "New prayer point" slides up as a sheet over My prayers (Figma 5.3–5.5). */}
      <Stack.Screen
        name="add"
        options={{
          presentation: "formSheet",
          sheetAllowedDetents: [0.7, 0.92],
          sheetGrabberVisible: true,
          sheetCornerRadius: 28,
        }}
      />
      {/* "God answered!" covers the whole screen, with a ✕ to close (Figma 5.6). */}
      <Stack.Screen name="answered/[id]" options={{ presentation: "fullScreenModal" }} />
    </Stack>
  );
}
