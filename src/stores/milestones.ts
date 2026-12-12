import { create } from "zustand";
import { persist } from "zustand/middleware";

import { useInbox } from "./inbox";
import { storage } from "./storage";

/** Streak lengths that get a celebration screen (Figma 2.13–2.15). */
export const MILESTONES = [7, 30, 100] as const;
export type Milestone = (typeof MILESTONES)[number];

export function isMilestone(days: number): days is Milestone {
  return (MILESTONES as readonly number[]).includes(days);
}

type MilestonesState = {
  /** Milestones already celebrated, so each one only shows once: [7, 30] */
  shown: Milestone[];
  /** True once the "Want the lamb to remind you?" screen (2.3) has been shown. */
  askedNotifications: boolean;
  /** True once the "Add the Lamba widget" screen (2.5) has been shown. Older saves lack it. */
  offeredWidget?: boolean;
  markShown: (days: Milestone) => void;
  markAskedNotifications: () => void;
  markOfferedWidget: () => void;
};

/** One-time screens the app has already shown: streak milestones and the reminder ask. */
export const useMilestones = create<MilestonesState>()(
  persist(
    (set) => ({
      shown: [],
      askedNotifications: false,
      markShown: (days) => set((s) => (s.shown.includes(days) ? s : { shown: [...s.shown, days] })),
      markAskedNotifications: () => set({ askedNotifications: true }),
      markOfferedWidget: () => set({ offeredWidget: true }),
    }),
    { name: "lamba-milestones", storage },
  ),
);

/** The inbox line for each milestone's badge (titles match the celebration screen). */
const BADGES: Record<Milestone, { title: string; body: string }> = {
  7: { title: "New badge: 7-day streak", body: "A whole week with God. Lamb is throwing a party." },
  30: { title: "New badge: 30-day streak", body: "30 days in a row. That is a habit now." },
  100: { title: "New badge: 100 days", body: "100 days with God. Every one of them was grace." },
};

/**
 * If `streak` is a milestone that hasn't been celebrated yet, remember it as shown, add its
 * badge to the inbox and return it. Otherwise return null. Used by Full day's "Finish" button.
 */
export function claimMilestone(streak: number): Milestone | null {
  if (!isMilestone(streak)) return null;
  const { shown, markShown } = useMilestones.getState();
  if (shown.includes(streak)) return null;
  markShown(streak);
  useInbox.getState().addItem({ id: `milestone-${streak}`, icon: "badge", href: "/settings/badges", ...BADGES[streak] });
  return streak;
}

/**
 * True the first time it's called, so the widget screen (2.5) shows once, after the first
 * full day. Used by Full day's "Finish" button.
 */
export function claimWidgetOffer(): boolean {
  const { offeredWidget, markOfferedWidget } = useMilestones.getState();
  if (offeredWidget) return false;
  markOfferedWidget();
  return true;
}
