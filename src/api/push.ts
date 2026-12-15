import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import { api } from "@/api/axiosinstance";
import { getTokens } from "@/api/tokens";
import { useAuth } from "@/stores/auth";

const supported = Platform.OS === "ios" || Platform.OS === "android";

// true if notifications are allowed
async function allowed() {
  try {
    return (await Notifications.getPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

// send this phone's push token to the server, when allowed
export async function registerPushToken() {
  if (!supported || !Device.isDevice) return null;
  if (!useAuth.getState().user || !(await getTokens())) return null;
  if (!(await allowed())) return null;
  try {
    const projectId = Constants.expoConfig?.extra?.eas?.projectId as string | undefined;
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
    await api.post("/me/push-token", { token, platform: Platform.OS });
    return token;
  } catch (error) {
    console.warn("Couldn't register for push", error);
    return null;
  }
}

// stop pushes to this phone before signing out
export async function removePushToken() {
  if (!supported) return;
  try {
    await api.delete("/me/push-token");
  } catch {}
}

let started = false;

// register on launch, sign-in and token changes
export function startPush() {
  if (started || !supported) return;
  started = true;

  let signedIn = !!useAuth.getState().user;
  useAuth.subscribe((s) => {
    const now = !!s.user;
    if (now && !signedIn) void registerPushToken();
    signedIn = now;
  });

  Notifications.addPushTokenListener(() => void registerPushToken());
  void registerPushToken();
}
