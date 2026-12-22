import { colorScheme } from "nativewind";
import { create } from "zustand";
import { persist } from "zustand/middleware";

import { useBible } from "./bible";
import { resetMyPlans } from "./catalog";
import { useCircles } from "./circles";
import { useMilestones } from "./milestones";
import { touchPreferences } from "./outbox";
import { usePlans } from "./plans";
import { useInbox } from "./inbox";
import { usePrayer } from "./prayer";
import { usePreferences } from "./preferences";
import { useProgress } from "./progress";
import { useSermons } from "./sermons";
import { storage } from "./storage";
import { useWardrobe } from "./wardrobe";
import { useWord } from "./word";

export type ThemeChoice = "system" | "light" | "dark";
export type AvatarStyle = "lamb" | "initials";

export type Notifications = {
  dailyReminder: boolean;
  streakAlerts: boolean;
  circleActivity: boolean;
  announcements: boolean;
};

type SettingsData = {
  theme: ThemeChoice;
  avatar: AvatarStyle;
  notifications: Notifications;
  personalWord: boolean;
};

type SettingsState = SettingsData & {
  setTheme: (theme: ThemeChoice) => void;
  setAvatar: (avatar: AvatarStyle) => void;
  setNotification: (key: keyof Notifications, on: boolean) => void;
  setPersonalWord: (on: boolean) => void;
};

const initial: SettingsData = {
  theme: "system",
  avatar: "lamb",
  notifications: { dailyReminder: true, streakAlerts: true, circleActivity: false, announcements: true },
  personalWord: true,
};

// theme, avatar and notification settings
export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      ...initial,
      setTheme: (theme) => {
        colorScheme.set(theme);
        set({ theme });
        touchPreferences();
      },
      setAvatar: (avatar) => {
        set({ avatar });
        touchPreferences();
      },
      setNotification: (key, on) => {
        set((s) => ({ notifications: { ...s.notifications, [key]: on } }));
        touchPreferences();
      },
      setPersonalWord: (on) => {
        set({ personalWord: on });
        if (!on) useWord.getState().dropReasons();
        touchPreferences();
      },
    }),
    {
      name: "lamba-settings",
      storage,
      version: 1,
      migrate: (old) => {
        const s = old as Partial<SettingsData>;
        return {
          ...initial,
          ...s,
          notifications: { ...initial.notifications, ...s.notifications },
          personalWord: s.personalWord ?? true,
        } as SettingsState;
      },
      onRehydrateStorage: () => (state) => {
        if (state && state.theme !== "system") colorScheme.set(state.theme);
      },
    },
  ),
);

// reset every store to its first-install state
export function clearLocalData() {
  usePreferences.setState(usePreferences.getInitialState(), true);
  useProgress.setState(useProgress.getInitialState(), true);
  usePrayer.setState(usePrayer.getInitialState(), true);
  useBible.setState(useBible.getInitialState(), true);
  useInbox.setState(useInbox.getInitialState(), true);
  useCircles.setState(useCircles.getInitialState(), true);
  resetMyPlans();
  usePlans.setState(usePlans.getInitialState(), true);
  useWardrobe.setState(useWardrobe.getInitialState(), true);
  useSermons.setState(useSermons.getInitialState(), true);
  useMilestones.setState(useMilestones.getInitialState(), true);
  useWord.setState(useWord.getInitialState(), true);
  colorScheme.set("system");
  useSettings.setState(useSettings.getInitialState(), true);
}
