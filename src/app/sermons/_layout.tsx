import { Stack } from "expo-router";

export default function Layout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* Notes slide up as a sheet over the sermon (Figma 2.10), with a grabber to pull it down. */}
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
