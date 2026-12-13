import { Stack } from "expo-router";

/** Bottom sheet that is as tall as its content, with a grabber to pull it down. */
const sheet = {
  presentation: "formSheet",
  sheetAllowedDetents: "fitToContents",
  sheetGrabberVisible: true,
  sheetCornerRadius: 28,
} as const;

export default function CirclesLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* 6.4 Member actions, 6.11 Leave, 6.12 Delete, plus the small edit sheets. */}
      <Stack.Screen name="[id]/member/[memberId]" options={sheet} />
      <Stack.Screen name="[id]/leave" options={sheet} />
      <Stack.Screen name="[id]/delete" options={sheet} />
      <Stack.Screen name="[id]/rename" options={sheet} />
      <Stack.Screen name="[id]/new-testimony" options={sheet} />
      {/* Prayer requests: ask your circle, and manage your own request. */}
      <Stack.Screen name="[id]/ask" options={sheet} />
      <Stack.Screen name="[id]/request/[requestId]" options={sheet} />
      {/* 6.8 is a full purple celebration screen. */}
      <Stack.Screen name="[id]/gap" options={{ presentation: "fullScreenModal" }} />
    </Stack>
  );
}
