import "../global.css";

import { BricolageGrotesque_700Bold } from "@expo-google-fonts/bricolage-grotesque/700Bold";
import { BricolageGrotesque_800ExtraBold } from "@expo-google-fonts/bricolage-grotesque/800ExtraBold";
import { Inter_400Regular } from "@expo-google-fonts/inter/400Regular";
import { Inter_600SemiBold } from "@expo-google-fonts/inter/600SemiBold";
import { Inter_700Bold } from "@expo-google-fonts/inter/700Bold";
import { Kalam_700Bold } from "@expo-google-fonts/kalam/700Bold";
import { Literata_400Regular } from "@expo-google-fonts/literata/400Regular";
import { QueryClientProvider } from "@tanstack/react-query";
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

import { endLocalSession, queryClient } from "@/api/queryClient";
import { startPush } from "@/api/push";
import { startSync } from "@/api/sync";
import { clearTokens, getTokens } from "@/api/tokens";
import { SplashOverlay } from "@/components/SplashOverlay";
import { AppStatusBlocker } from "@/components/states/AppStatusScreens";
import { useNotifications } from "@/hooks/useNotifications";
import { finishAccountDeletion } from "@/lib/account";
import { checkAppStatus, useAppStatus } from "@/lib/app-status";
import { showRemindersInForeground } from "@/lib/notifications";
import { clearOldPrayerActivities } from "@/lib/prayer-activity";
import { startWidgetSync } from "@/lib/widgets";
import { ThemeProvider } from "@/providers/ThemeProvider";
import { useAuth } from "@/stores/auth";
import { useBible } from "@/stores/bible";
import { useCircles } from "@/stores/circles";
import { useCatalog } from "@/stores/catalog";
import { useInbox } from "@/stores/inbox";
import { useMilestones } from "@/stores/milestones";
import { useOutbox } from "@/stores/outbox";
import { usePlans } from "@/stores/plans";
import { usePrayer } from "@/stores/prayer";
import { usePreferences } from "@/stores/preferences";
import { useProgress } from "@/stores/progress";
import { useSermonCatalog } from "@/stores/sermon-catalog";
import { useSermons } from "@/stores/sermons";
import { useSettings } from "@/stores/settings";
import { useWardrobe } from "@/stores/wardrobe";
import { useWord } from "@/stores/word";

SplashScreen.preventAutoHideAsync();
showRemindersInForeground();
startWidgetSync();
clearOldPrayerActivities();
checkAppStatus();

export const unstable_settings = {
  anchor: "(onboarding)",
};

// root layout
export default function RootLayout() {
  const isSignedIn = useAuth((s) => s.user !== null);
  const storesLoaded = useStoresLoaded();
  const blocked = useAppStatus((s) => s.status.kind !== "ok");

  const colorScheme = useColorScheme();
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
      if (useAuth.getState().pendingDeletion) finishAccountDeletion();
      void checkTokens().then(() => {
        startSync();
        startPush();
      });
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError, storesLoaded]);

  useNotifications(isSignedIn && storesLoaded && (fontsLoaded || !!fontError));

  if ((!fontsLoaded && !fontError) || !storesLoaded) {
    return null;
  }

  if (blocked)
    return (
      <ThemeProvider>
        <AppStatusBlocker />
      </ThemeProvider>
    );

  return (
    <QueryClientProvider client={queryClient}>
      <KeyboardProvider>
        <ThemeProvider>
          <NavigationThemeProvider
            value={colorScheme === "dark" ? DarkTheme : DefaultTheme}
          >
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Screen name="link" />
              <Stack.Protected guard={!isSignedIn}>
                <Stack.Screen name="(onboarding)" />
                <Stack.Screen name="(auth)" />
              </Stack.Protected>
              <Stack.Protected guard={isSignedIn}>
                <Stack.Screen name="(tabs)" />
                <Stack.Screen name="bible" />
                <Stack.Screen name="prayer" />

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
                      : {
                          presentation: "modal",
                          animation: "slide_from_bottom",
                        }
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
    </QueryClientProvider>
  );
}

// sync saved tokens with the signed-in user
async function checkTokens() {
  const tokens = await getTokens();
  if (useAuth.getState().user && !tokens) await endLocalSession();
  else if (!useAuth.getState().user && tokens) await clearTokens();
}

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
  useSermonCatalog,
  useCatalog,
  useOutbox,
  useWord,
];
// check all stores are loaded
const allLoaded = () =>
  persistedStores.every((store) => store.persist.hasHydrated());

// listen for stores finishing loading
function subscribeToHydration(onChange: () => void) {
  const unsubscribers = persistedStores.map((store) =>
    store.persist.onFinishHydration(onChange),
  );
  return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
}

// wait for persisted stores to load
function useStoresLoaded() {
  return useSyncExternalStore(subscribeToHydration, allLoaded);
}
