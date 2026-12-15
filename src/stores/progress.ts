import { create } from "zustand";
import { persist } from "zustand/middleware";

import type { TrackId } from "@/data/types";
import { dayKey } from "@/lib/dates";
import type { DoneByDay } from "@/lib/progress";
import { queueChange } from "./outbox";
import { storage } from "./storage";

type ProgressData = {
  done: DoneByDay;
  graceUsed: string[];
};

type ProgressState = ProgressData & {
  toggleDone: (id: TrackId) => void;
  markDone: (id: TrackId) => void;
  spendGraceDay: (key: string) => void;
};

// empty history for a fresh install
const seed = (): ProgressData => ({ done: {}, graceUsed: [] });

// tracks done each day and grace days used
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
      markDone: (id) => {
        const now = new Date();
        const key = dayKey(now);
        set((s) => {
          const today = s.done[key] ?? [];
          return today.includes(id) ? s : { done: { ...s.done, [key]: [...today, id] } };
        });
        if (id !== "prayer") {
          queueChange({ type: "dayTrack", op: "upsert", data: { localDate: key, track: id, doneAt: now.toISOString() } });
        }
      },
      spendGraceDay: (key) => {
        set((s) => (s.graceUsed.includes(key) ? s : { graceUsed: [...s.graceUsed, key] }));
        queueChange({ type: "graceDay", op: "upsert", data: { localDate: key } });
      },
    }),
    {
      name: "lamba-progress",
      storage,
      version: 1,
      migrate: () => seed(),
    },
  ),
);
