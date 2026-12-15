import { create } from "zustand";
import { persist } from "zustand/middleware";

import type { PlanProgress } from "@/lib/plans";
import { queueChange } from "./outbox";
import { storage } from "./storage";

type PlansData = {
  started: Record<string, PlanProgress>;
  activeId: string | null;
};

type PlansState = PlansData & {
  start: (id: string) => void;
  toggleDay: (id: string, day: number) => void;
  restart: (id: string) => void;
  leave: (id: string) => void;
};

// no plans for a fresh install
const seed = (): PlansData => ({ started: {}, activeId: null });

// move saved progress to a new plan id
function renamePlan(data: PlansData, from: string, to: string): PlansData {
  const { [from]: old, ...started } = data.started ?? {};
  return {
    ...data,
    started: old && !started[to] ? { ...started, [to]: old } : started,
    activeId: data.activeId === from ? to : data.activeId,
  };
}

// empty progress starting now
const fresh = (): PlanProgress => ({ startedAt: new Date().toISOString(), done: [], updatedAt: new Date().toISOString() });

// stamp a plan as changed now
const stamp = (p: PlanProgress): PlanProgress => ({ ...p, updatedAt: new Date().toISOString() });

// queue a plan's progress, or its removal
function queuePlan(id: string | null) {
  if (!id) return;
  const { started, activeId } = usePlans.getState();
  const p = started[id];
  if (!p) return;
  queueChange({
    type: "planProgress",
    op: "upsert",
    data: { planId: id, startedAt: p.startedAt, done: p.done, active: activeId === id, updatedAt: p.updatedAt },
  });
}

// make a plan active, queueing the one it replaces
function activate(set: (fn: (s: PlansData) => Partial<PlansData>) => void, id: string, progress: (s: PlansData) => PlanProgress) {
  const before = usePlans.getState().activeId;
  set((s) => ({
    activeId: id,
    started: {
      ...s.started,
      [id]: stamp(progress(s)),
      ...(before && before !== id && s.started[before] ? { [before]: stamp(s.started[before]) } : {}),
    },
  }));
  if (before !== id) queuePlan(before);
  queuePlan(id);
}

// started reading plans and the active one
export const usePlans = create<PlansState>()(
  persist(
    (set) => ({
      ...seed(),
      start: (id) => activate(set, id, (s) => s.started[id] ?? fresh()),
      toggleDay: (id, day) => {
        set((s) => {
          const progress = s.started[id];
          if (!progress) return {};
          const done = progress.done.includes(day)
            ? progress.done.filter((d) => d !== day)
            : [...progress.done, day].sort((a, b) => a - b);
          return { started: { ...s.started, [id]: stamp({ ...progress, done }) } };
        });
        queuePlan(id);
      },
      restart: (id) => activate(set, id, () => fresh()),
      leave: (id) => {
        const wasActive = usePlans.getState().activeId === id;
        set((s) => {
          const { [id]: _left, ...rest } = s.started;
          const next = wasActive ? (Object.keys(rest)[0] ?? null) : s.activeId;
          return {
            started: next && wasActive ? { ...rest, [next]: stamp(rest[next]) } : rest,
            activeId: next,
          };
        });
        queueChange({ type: "planProgress", op: "delete", data: { planId: id, updatedAt: new Date().toISOString() } });
        if (wasActive) queuePlan(usePlans.getState().activeId);
      },
    }),
    {
      name: "lamba-plans",
      storage,
      version: 2,
      migrate: (saved, version) => {
        if (version < 1) return seed() as PlansState;
        const data = saved as PlansData;
        return renamePlan(data, "cci-prayer-21", "prayer-21-readings") as PlansState;
      },
    },
  ),
);
