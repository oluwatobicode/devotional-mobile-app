import { Stack } from "expo-router";

export default function AuthenticationLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="create-account" />
      <Stack.Screen name="sign-up-email" />
      <Stack.Screen name="verify-email" />
      <Stack.Screen name="sign-in" />
      <Stack.Screen name="forgot-password" />
      <Stack.Screen name="check-email" />
      <Stack.Screen name="reset-password" />
    </Stack>
  );
}
