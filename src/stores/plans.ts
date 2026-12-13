import { create } from "zustand";
import { persist } from "zustand/middleware";

import { addDays } from "@/lib/dates";
import type { PlanProgress } from "@/lib/plans";
import { storage } from "./storage";

type PlansData = {
  /** Plan id → when it was started and which days were ticked off. */
  started: Record<string, PlanProgress>;
  /** The plan shown on Today and as "Featured · in progress". */
  activeId: string | null;
};

type PlansState = PlansData & {
  /** Start a plan (or pick it up again) and make it the active one. */
  start: (id: string) => void;
  /** Tick a day off, or untick it. Day numbers start at 1. */
  toggleDay: (id: string, day: number) => void;
  /** Clear the ticks and begin again from day 1. */
  restart: (id: string) => void;
  /** Stop a plan and forget its progress. */
  leave: (id: string) => void;
};

// Fake progress so Today and the plans list have something to show (Figma 2.11, 3.12: day 12).
function seed(): PlansData {
  return {
    started: {
      "gospels-30": {
        startedAt: addDays(new Date(), -11).toISOString(),
        done: Array.from({ length: 11 }, (_, i) => i + 1),
      },
    },
    activeId: "gospels-30",
  };
}

/** Moves saved progress (and the active plan) from an old plan id to a new one. Other plans stay as they are. */
function renamePlan(data: PlansData, from: string, to: string): PlansData {
  const { [from]: old, ...started } = data.started ?? {};
  return {
    ...data,
    started: old && !started[to] ? { ...started, [to]: old } : started,
    activeId: data.activeId === from ? to : data.activeId,
  };
}

const fresh = (): PlanProgress => ({ startedAt: new Date().toISOString(), done: [] });

export const usePlans = create<PlansState>()(
  persist(
    (set) => ({
      ...seed(),
      start: (id) => set((s) => ({ activeId: id, started: { ...s.started, [id]: s.started[id] ?? fresh() } })),
      toggleDay: (id, day) =>
        set((s) => {
          const progress = s.started[id];
          if (!progress) return {};
          const done = progress.done.includes(day)
            ? progress.done.filter((d) => d !== day)
            : [...progress.done, day].sort((a, b) => a - b);
          return { started: { ...s.started, [id]: { ...progress, done } } };
        }),
      restart: (id) => set((s) => ({ activeId: id, started: { ...s.started, [id]: fresh() } })),
      leave: (id) =>
        set((s) => {
          const { [id]: _left, ...rest } = s.started;
          // If the active plan was left, fall back to another started plan (if any).
          const activeId = s.activeId === id ? (Object.keys(rest)[0] ?? null) : s.activeId;
          return { started: rest, activeId };
        }),
    }),
    {
      name: "lamba-plans",
      storage,
      // Version 2 renamed the "cci-prayer-21" plan to "prayer-21-readings" (no church-wide circles).
      version: 2,
      migrate: (saved, version) => {
        // Version 0 is from before plans were finished: start fresh.
        if (version < 1) return seed() as PlansState;
        const data = saved as PlansData;
        return renamePlan(data, "cci-prayer-21", "prayer-21-readings") as PlansState;
      },
    },
  ),
);
