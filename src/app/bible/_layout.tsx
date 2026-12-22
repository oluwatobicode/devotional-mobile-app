import { Stack } from "expo-router";

// bible stack layout
export default function Layout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="share" options={{ presentation: "modal" }} />
      <Stack.Screen
        name="translation"
        options={{
          presentation: "formSheet",
          sheetAllowedDetents: [0.7, 1],
          sheetGrabberVisible: true,
          sheetCornerRadius: 28,
        }}
      />
    </Stack>
  );
}
