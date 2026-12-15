import { create } from "zustand";

import type { QuietTimeId, TrackId } from "@/data/types";
import type { User } from "./auth";

type OnboardingData = {
  name: string;
  tracks: TrackId[];
  quietTime: QuietTimeId;
  pendingUser: User | null;
};

type OnboardingState = OnboardingData & {
  setName: (name: string) => void;
  toggleTrack: (id: TrackId) => void;
  setQuietTime: (id: QuietTimeId) => void;
  setPendingUser: (user: User | null) => void;
  reset: () => void;
};

const initial: OnboardingData = {
  name: "",
  tracks: ["bible", "prayer"],
  quietTime: "morning",
  pendingUser: null,
};

// answers collected during onboarding
export const useOnboarding = create<OnboardingState>((set) => ({
  ...initial,
  setName: (name) => set({ name }),
  toggleTrack: (id) =>
    set((s) => ({
      tracks: s.tracks.includes(id)
        ? s.tracks.filter((t) => t !== id)
        : [...s.tracks, id],
    })),
  setQuietTime: (id) => set({ quietTime: id }),
  setPendingUser: (user) => set({ pendingUser: user }),
  reset: () => set(initial),
}));
