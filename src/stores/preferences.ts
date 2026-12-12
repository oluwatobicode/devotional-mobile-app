import { create } from "zustand";
import { persist } from "zustand/middleware";

import type { QuietTimeId, TrackId } from "@/data/types";
import { storage } from "./storage";

type PreferencesState = {
  /** The tracks picked in onboarding: these make up the daily plan on Today. */
  tracks: TrackId[];
  quietTime: QuietTimeId;
  setPlan: (tracks: TrackId[], quietTime: QuietTimeId) => void;
};

export const usePreferences = create<PreferencesState>()(
  persist(
    (set) => ({
      tracks: ["bible", "prayer"],
      quietTime: "morning",
      setPlan: (tracks, quietTime) => set({ tracks, quietTime }),
    }),
    { name: "lamba-preferences", storage },
  ),
);
