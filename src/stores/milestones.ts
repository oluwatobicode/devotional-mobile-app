import { create } from "zustand";
import { persist } from "zustand/middleware";

import { useInbox } from "./inbox";
import { queueChange, touchPreferences } from "./outbox";
import { storage } from "./storage";

export const MILESTONES = [7, 30, 100] as const;
export type Milestone = (typeof MILESTONES)[number];

// true if the streak length is a milestone
export function isMilestone(days: number): days is Milestone {
  return (MILESTONES as readonly number[]).includes(days);
}

type MilestonesState = {
  shown: Milestone[];
  askedNotifications: boolean;
  offeredWidget?: boolean;
  markShown: (days: Milestone) => void;
  markAskedNotifications: () => void;
  markOfferedWidget: () => void;
};

// one-time screens already shown
export const useMilestones = create<MilestonesState>()(
  persist(
    (set) => ({
      shown: [],
      askedNotifications: false,
      markShown: (days) => {
        set((s) => (s.shown.includes(days) ? s : { shown: [...s.shown, days] }));
        queueChange({ type: "milestone", op: "upsert", data: { days, seenAt: new Date().toISOString() } });
      },
      markAskedNotifications: () => {
        set({ askedNotifications: true });
        touchPreferences();
      },
      markOfferedWidget: () => {
        set({ offeredWidget: true });
        touchPreferences();
      },
    }),
    { name: "lamba-milestones", storage },
  ),
);

const BADGES: Record<Milestone, { title: string; body: string }> = {
  7: { title: "New badge: 7-day streak", body: "A whole week with God. Lamb is throwing a party." },
  30: { title: "New badge: 30-day streak", body: "30 days in a row. That is a habit now." },
  100: { title: "New badge: 100 days", body: "100 days with God. Every one of them was grace." },
};

// claim a new streak milestone and its badge
export function claimMilestone(streak: number): Milestone | null {
  if (!isMilestone(streak)) return null;
  const { shown, markShown } = useMilestones.getState();
  if (shown.includes(streak)) return null;
  markShown(streak);
  useInbox.getState().addItem({ id: `milestone-${streak}`, icon: "badge", href: "/settings/badges", ...BADGES[streak] });
  return streak;
}

// true the first time, to offer the widget once
export function claimWidgetOffer(): boolean {
  const { offeredWidget, markOfferedWidget } = useMilestones.getState();
  if (offeredWidget) return false;
  markOfferedWidget();
  return true;
}
