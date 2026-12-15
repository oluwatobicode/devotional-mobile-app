import { create } from "zustand";
import { persist } from "zustand/middleware";

import type { Circle } from "@/lib/circles";
import { storage } from "./storage";

export type PendingCover = {
  circleId: string;
  memberId: string;
  day: string;
  key: string;
  sessionId?: string;
};

type CirclesData = {
  circles: Circle[];
  gapThanked: string[];
  pendingCover: PendingCover | null;
};

type CirclesState = CirclesData & {
  setCircles: (circles: Circle[]) => void;
  putCircle: (circle: Circle) => void;
  dropCircle: (id: string) => void;
  patchCircle: (id: string, change: (c: Circle) => Circle) => void;
  thankPartner: (id: string, date: string) => void;
  setPendingCover: (cover: PendingCover | null) => void;
};

const initial = (): CirclesData => ({ circles: [], gapThanked: [], pendingCover: null });

// keep the wall and requests a list answer leaves out
function keepDetail(next: Circle, old: Circle | undefined): Circle {
  if (!old || next.testimonyCount !== undefined) return next;
  return {
    ...next,
    testimonies: old.testimonies,
    requests: old.requests,
    testimonyCount: old.testimonyCount,
    testimoniesNextCursor: old.testimoniesNextCursor,
    requestsNextCursor: old.requestsNextCursor,
  };
}

// circles from the server, saved for offline
export const useCircles = create<CirclesState>()(
  persist(
    (set) => ({
      ...initial(),
      setCircles: (circles) =>
        set((s) => ({ circles: circles.map((c) => keepDetail(c, s.circles.find((o) => o.id === c.id))) })),
      putCircle: (circle) =>
        set((s) => {
          const old = s.circles.find((c) => c.id === circle.id);
          const next = keepDetail(circle, old);
          return { circles: old ? s.circles.map((c) => (c.id === circle.id ? next : c)) : [...s.circles, next] };
        }),
      dropCircle: (id) =>
        set((s) => ({
          circles: s.circles.filter((c) => c.id !== id),
          pendingCover: s.pendingCover?.circleId === id ? null : s.pendingCover,
        })),
      patchCircle: (id, change) => set((s) => ({ circles: s.circles.map((c) => (c.id === id ? change(c) : c)) })),
      thankPartner: (id, date) =>
        set((s) => {
          const key = `${id}:${date}`;
          return s.gapThanked.includes(key) ? s : { gapThanked: [...s.gapThanked, key] };
        }),
      setPendingCover: (pendingCover) => set({ pendingCover }),
    }),
    {
      name: "lamba-circles",
      storage,
      version: 4,
      migrate: () => initial() as CirclesState,
    },
  ),
);

// one circle by id
export function useCircle(id: string | undefined) {
  return useCircles((s) => s.circles.find((c) => c.id === id));
}

// members you nudged today in a circle
export function useNudgedToday(circleId: string) {
  return useCircles((s) => s.circles.find((c) => c.id === circleId)?.nudgedToday) ?? [];
}

// members you covered today and covers left this week
export function useGaps(circle: Circle | undefined) {
  return {
    coveredToday: circle?.gaps.coveredToday ?? [],
    leftThisWeek: circle?.gaps.leftThisWeek ?? 0,
  };
}

// true if you thanked your partner for this cover
export function useThanked(circle: Circle | undefined) {
  const date = circle?.partner?.stoodInGap?.date;
  return useCircles((s) => !!date && s.gapThanked.includes(`${circle?.id}:${date}`));
}
