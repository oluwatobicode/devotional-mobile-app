import { Stack } from "expo-router";

// sermons stack layout
export default function Layout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen
        name="[id]/notes"
        options={{
          presentation: "formSheet",
          sheetAllowedDetents: [0.75, 0.92],
          sheetGrabberVisible: true,
          sheetCornerRadius: 28,
        }}
      />
    </Stack>
  );
}
