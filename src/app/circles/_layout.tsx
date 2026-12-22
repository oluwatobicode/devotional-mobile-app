import { Stack } from "expo-router";

const sheet = {
  presentation: "formSheet",
  sheetAllowedDetents: "fitToContents",
  sheetGrabberVisible: true,
  sheetCornerRadius: 28,
} as const;

// circles layout
export default function CirclesLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="[id]/member/[memberId]" options={sheet} />
      <Stack.Screen name="[id]/leave" options={sheet} />
      <Stack.Screen name="[id]/delete" options={sheet} />
      <Stack.Screen name="[id]/rename" options={sheet} />
      <Stack.Screen name="[id]/new-testimony" options={sheet} />
      <Stack.Screen name="[id]/ask" options={sheet} />
      <Stack.Screen name="[id]/request/[requestId]" options={sheet} />
      <Stack.Screen name="[id]/report" options={sheet} />
      <Stack.Screen name="[id]/gap" options={{ presentation: "fullScreenModal" }} />
    </Stack>
  );
}
