import { create } from "zustand";
import { persist } from "zustand/middleware";

import type { TrackId } from "@/data/types";
import { addDays, dayKey } from "@/lib/dates";
import type { DoneByDay } from "@/lib/progress";
import { storage } from "./storage";

type ProgressData = {
  /** What was done on each day: { "2026-12-10": ["bible", "prayer"] } */
  done: DoneByDay;
  /** Days covered by a grace day: ["2026-12-10"] */
  graceUsed: string[];
};

type ProgressState = ProgressData & {
  /** Mark a track done today, or undo it. */
  toggleDone: (id: TrackId) => void;
  /** Mark a track done today (does nothing if it already is). */
  markDone: (id: TrackId) => void;
  /** Spend a grace day on a missed day. */
  spendGraceDay: (key: string) => void;
};

// Fake history so there is something to show: 12 days done, then yesterday missed.
// On first open the app spends a grace day on yesterday and shows "Missed a day".
function seed(): ProgressData {
  const today = new Date();
  const done: DoneByDay = {};
  for (let i = 2; i <= 13; i++) {
    done[dayKey(addDays(today, -i))] = ["bible", "prayer", "sermons"];
  }
  return { done, graceUsed: [] };
}

export const useProgress = create<ProgressState>()(
  persist(
    (set) => ({
      ...seed(),
      toggleDone: (id) =>
        set((s) => {
          const key = dayKey(new Date());
          const today = s.done[key] ?? [];
          const next = today.includes(id) ? today.filter((t) => t !== id) : [...today, id];
          return { done: { ...s.done, [key]: next } };
        }),
      markDone: (id) =>
        set((s) => {
          const key = dayKey(new Date());
          const today = s.done[key] ?? [];
          return today.includes(id) ? s : { done: { ...s.done, [key]: [...today, id] } };
        }),
      spendGraceDay: (key) =>
        set((s) => (s.graceUsed.includes(key) ? s : { graceUsed: [...s.graceUsed, key] })),
    }),
    {
      name: "lamba-progress",
      storage,
      // Bump `version` when the saved shape changes. Old saved data is replaced by `migrate`.
      version: 1,
      migrate: () => seed(),
    },
  ),
);
