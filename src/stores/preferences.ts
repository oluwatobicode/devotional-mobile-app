import { create } from "zustand";
import { persist } from "zustand/middleware";

import type { QuietTimeId, TrackId } from "@/data/types";
import { touchPreferences } from "./outbox";
import { storage } from "./storage";

type PreferencesState = {
  tracks: TrackId[];
  quietTime: QuietTimeId;
  setPlan: (tracks: TrackId[], quietTime: QuietTimeId) => void;
};

// daily plan tracks and quiet time
export const usePreferences = create<PreferencesState>()(
  persist(
    (set) => ({
      tracks: ["bible", "prayer"],
      quietTime: "morning",
      setPlan: (tracks, quietTime) => {
        set({ tracks, quietTime });
        touchPreferences();
      },
    }),
    { name: "lamba-preferences", storage },
  ),
);
