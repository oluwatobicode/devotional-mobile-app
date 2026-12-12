import { colorScheme } from "nativewind";
import { create } from "zustand";
import { persist } from "zustand/middleware";

import { useBible } from "./bible";
import { useCircles } from "./circles";
import { usePlans } from "./plans";
import { useInbox } from "./inbox";
import { usePrayer } from "./prayer";
import { usePreferences } from "./preferences";
import { useProgress } from "./progress";
import { storage } from "./storage";
import { useWardrobe } from "./wardrobe";

export type ThemeChoice = "system" | "light" | "dark";
export type AvatarStyle = "lamb" | "initials";

export type Notifications = {
  /** A nudge at your quiet time. */
  dailyReminder: boolean;
  /** "Your streak ends tonight" in the evening if today is not done. */
  streakAlerts: boolean;
  /** New prayer requests and replies in your circles. */
  circleActivity: boolean;
};

type SettingsData = {
  theme: ThemeChoice;
  avatar: AvatarStyle;
  notifications: Notifications;
};

type SettingsState = SettingsData & {
  setTheme: (theme: ThemeChoice) => void;
  setAvatar: (avatar: AvatarStyle) => void;
  setNotification: (key: keyof Notifications, on: boolean) => void;
};

const initial: SettingsData = {
  theme: "system",
  avatar: "lamb",
  notifications: { dailyReminder: true, streakAlerts: true, circleActivity: false },
};

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      ...initial,
      setTheme: (theme) => {
        // NativeWind tells the phone which appearance to use; every `bg-…`/`text-…` follows.
        colorScheme.set(theme);
        set({ theme });
      },
      setAvatar: (avatar) => set({ avatar }),
      setNotification: (key, on) =>
        set((s) => ({ notifications: { ...s.notifications, [key]: on } })),
    }),
    {
      name: "lamba-settings",
      storage,
      // Runs once the saved settings are loaded: apply the saved theme on app start.
      onRehydrateStorage: () => (state) => {
        if (state && state.theme !== "system") colorScheme.set(state.theme);
      },
    },
  ),
);

/**
 * Wipes everything this phone remembers about the user (used after deleting the account).
 * Each store goes back to how it was on first install. Sign-out is done separately.
 */
export function clearLocalData() {
  // `true` replaces the whole state instead of merging into it.
  usePreferences.setState(usePreferences.getInitialState(), true);
  useProgress.setState(useProgress.getInitialState(), true);
  usePrayer.setState(usePrayer.getInitialState(), true);
  useBible.setState(useBible.getInitialState(), true);
  useInbox.setState(useInbox.getInitialState(), true);
  useCircles.setState(useCircles.getInitialState(), true);
  usePlans.setState(usePlans.getInitialState(), true);
  useWardrobe.setState(useWardrobe.getInitialState(), true);
  useSettings.getState().setTheme("system");
  useSettings.setState(useSettings.getInitialState(), true);
}
