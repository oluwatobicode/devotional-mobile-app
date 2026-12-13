import "../global.css";

import { BricolageGrotesque_700Bold } from "@expo-google-fonts/bricolage-grotesque/700Bold";
import { BricolageGrotesque_800ExtraBold } from "@expo-google-fonts/bricolage-grotesque/800ExtraBold";
import { Inter_400Regular } from "@expo-google-fonts/inter/400Regular";
import { Inter_600SemiBold } from "@expo-google-fonts/inter/600SemiBold";
import { Inter_700Bold } from "@expo-google-fonts/inter/700Bold";
import { Kalam_700Bold } from "@expo-google-fonts/kalam/700Bold";
import { Literata_400Regular } from "@expo-google-fonts/literata/400Regular";
import { useFonts } from "expo-font";
import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider as NavigationThemeProvider,
  Stack,
} from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Platform, useColorScheme } from "react-native";
import { KeyboardProvider } from "react-native-keyboard-controller";

import { SplashOverlay } from "@/components/SplashOverlay";
import { AppStatusBlocker } from "@/components/states/AppStatusScreens";
import { checkAppStatus, useAppStatus } from "@/lib/app-status";
import { useNotifications } from "@/hooks/useNotifications";
import { showRemindersInForeground } from "@/lib/notifications";
import { startWidgetSync } from "@/lib/widgets";
import { ThemeProvider } from "@/providers/ThemeProvider";
import { finishAccountDeletion } from "@/lib/account";
import { useAuth } from "@/stores/auth";
import { usePreferences } from "@/stores/preferences";
import { useBible } from "@/stores/bible";
import { useCircles } from "@/stores/circles";
import { usePlans } from "@/stores/plans";
import { useWardrobe } from "@/stores/wardrobe";
import { useInbox } from "@/stores/inbox";
import { useMilestones } from "@/stores/milestones";
import { usePrayer } from "@/stores/prayer";
import { useProgress } from "@/stores/progress";
import { useSermons } from "@/stores/sermons";
import { useSettings } from "@/stores/settings";

SplashScreen.preventAutoHideAsync();
showRemindersInForeground();
startWidgetSync(); // keeps home screen widgets in sync (no-op in Expo Go)
checkAppStatus(); // Force update / maintenance (Figma 11.20, 11.21). A stub that says "ok" for now.

// The screen the app opens on. Without this, Expo Router picks the first group
// alphabetically, which is (auth). When signed in, (onboarding) is hidden by its
// guard, so the app opens on the first screen that is allowed: (tabs).
export const unstable_settings = {
  anchor: "(onboarding)",
};

export default function RootLayout() {
  const isSignedIn = useAuth((s) => s.user !== null);
  const storesLoaded = useStoresLoaded();
  const blocked = useAppStatus((s) => s.status.kind !== "ok");

  const colorScheme = useColorScheme();
  // The full Figma splash (lamb + name + tagline) shown briefly after the native one.
  const [introDone, setIntroDone] = useState(false);

  const [fontsLoaded, fontError] = useFonts({
    BricolageGrotesque_700Bold,
    BricolageGrotesque_800ExtraBold,
    Inter_400Regular,
    Inter_600SemiBold,
    Inter_700Bold,
    Kalam_700Bold,
    Literata_400Regular,
  });

  useEffect(() => {
    if ((fontsLoaded || fontError) && storesLoaded) {
      // The app was closed on "Account deleted" before "Done": finish signing out now.
      if (useAuth.getState().pendingDeletion) finishAccountDeletion();
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError, storesLoaded]);

  // Opens the right screen when a notification is tapped (waits until the app is on screen).
  useNotifications(isSignedIn && storesLoaded && (fontsLoaded || !!fontError));

  // Keep the splash screen up until fonts are ready and we know if someone is signed in.
  if ((!fontsLoaded && !fontError) || !storesLoaded) {
    return null;
  }

  // App too old or server down for maintenance: show only that screen.
  if (blocked)
    return (
      <ThemeProvider>
        <AppStatusBlocker />
      </ThemeProvider>
    );

  return (
    // KeyboardProvider lets screens move out of the keyboard's way on Android too
    // (Expo apps draw edge-to-edge there, so the window no longer shrinks for the keyboard).
    <KeyboardProvider>
      <ThemeProvider>
        <NavigationThemeProvider
          value={colorScheme === "dark" ? DarkTheme : DefaultTheme}
        >
          {/* How it works: `Stack.Protected` hides screens whose `guard` is false. Signed out, the
first available screen is `(onboarding)`, so the app opens there. After sign-up you
call `setUser(...)` then `router.replace('/')` to land on Today. */}
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Protected guard={!isSignedIn}>
              <Stack.Screen name="(onboarding)" />
              <Stack.Screen name="(auth)" />
            </Stack.Protected>
            <Stack.Protected guard={isSignedIn}>
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="bible" />
              <Stack.Screen name="prayer" />
            {/* "New prayer point" (Figma 5.3–5.5). Lives here, not in prayer/, so the sheet opens
                over the screen you were on. iPhone: a sheet. Android: a full-height screen,
                because there the keyboard lifted the whole sheet and hid its ✕. */}
            <Stack.Screen
              name="new-prayer"
              options={
                Platform.OS === "ios"
                  ? {
                      presentation: "formSheet",
                      sheetAllowedDetents: [0.7, 0.92],
                      sheetGrabberVisible: true,
                      sheetCornerRadius: 28,
                    }
                  : { presentation: "modal", animation: "slide_from_bottom" }
              }
            />
              <Stack.Screen name="sermons" />
              <Stack.Screen name="circles" />
              <Stack.Screen name="settings" />
              <Stack.Screen name="notifications" />
              <Stack.Screen
                name="(modals)"
                options={{ presentation: "fullScreenModal" }}
              />
            </Stack.Protected>
          </Stack>
          {introDone ? null : (
            <SplashOverlay onDone={() => setIntroDone(true)} />
          )}
        </NavigationThemeProvider>
      </ThemeProvider>
    </KeyboardProvider>
  );
}

/**
 * `persist` loads saved data from the phone asynchronously. Until it finishes, `user` is
 * null and progress is the fake seed, so without this the app would flash the Welcome
 * screen for signed-in people, or show the wrong streak.
 */
const persistedStores = [
  useAuth,
  usePreferences,
  useProgress,
  usePrayer,
  useBible,
  useMilestones,
  useSermons,
  useSettings,
  useInbox,
  useCircles,
  usePlans,
  useWardrobe,
];
const allLoaded = () =>
  persistedStores.every((store) => store.persist.hasHydrated());

/** Calls `onChange` whenever any persisted store finishes loading. Returns an unsubscribe. */
function subscribeToHydration(onChange: () => void) {
  const unsubscribers = persistedStores.map((store) =>
    store.persist.onFinishHydration(onChange),
  );
  return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
}

/**
 * True once every persisted store has loaded. `useSyncExternalStore` is React's built-in way
 * to read a value that lives outside React: it reads `allLoaded()` on every render and
 * re-renders when a store reports it finished, so no state or effect is needed.
 */
function useStoresLoaded() {
  return useSyncExternalStore(subscribeToHydration, allLoaded);
}
