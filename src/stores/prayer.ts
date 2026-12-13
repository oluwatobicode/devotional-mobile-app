import { create } from "zustand";
import { persist } from "zustand/middleware";

import { suggestVerse } from "@/lib/suggest-verse";
import { storage } from "./storage";

export type PrayerVerse = { ref: string; suggested: boolean };

export type PrayerPoint = {
  id: string;
  text: string;
  verses: PrayerVerse[];
  /** ISO date the point was added. Missing on points saved before version 1. */
  createdAt?: string;
  /** ISO date God answered it. No value = still waiting (an "active" point). */
  answeredAt?: string;
  /** What God did, in the user's words (optional). */
  testimony?: string;
};

export type PrayerSession = {
  date: string;
  minutes: number;
  points: number;
  note: string;
  /** Which prayer points were on the list during this session (for the journal). */
  pointIds?: string[];
};

export type PrayerSettings = {
  minutes: number;
  splitRounds: boolean;
  gentleBell: boolean;
  keepScreenOn: boolean;
};

type PrayerState = {
  settings: PrayerSettings;
  points: PrayerPoint[];
  sessions: PrayerSession[];
  saveSettings: (settings: PrayerSettings) => void;
  /**
   * Adds a point. Pass `verses` to choose them yourself (the Add sheet does);
   * leave it out to get a suggested verse if one matches. Returns the new point's id.
   */
  addPoint: (text: string, verses?: PrayerVerse[]) => string;
  removePoint: (id: string) => void;
  removeVerse: (pointId: string, ref: string) => void;
  /** Marks a point answered today (or keeps the first answered date) and saves the testimony. */
  markAnswered: (id: string, testimony?: string) => void;
  /** Moves an answered point back to the active list. */
  reopenPoint: (id: string) => void;
  addSession: (session: PrayerSession) => void;
};

export const isAnswered = (p: PrayerPoint) => Boolean(p.answeredAt);

export const usePrayer = create<PrayerState>()(
  persist(
    (set) => ({
      settings: { minutes: 15, splitRounds: false, gentleBell: true, keepScreenOn: true },
      points: [
        {
          id: "p1",
          text: "Peace and focus during my exams",
          verses: [
            { ref: "Philippians 4:6–7", suggested: false },
            { ref: "Isaiah 26:3", suggested: false },
          ],
        },
        {
          id: "p2",
          text: "Wisdom for my new job",
          verses: [{ ref: "James 1:5", suggested: true }],
        },
      ],
      sessions: [],

      saveSettings: (settings) => set({ settings }),
      addPoint: (text, verses) => {
        const ref = verses ? null : suggestVerse(text);
        const point: PrayerPoint = {
          id: String(Date.now()),
          text: text.trim(),
          verses: verses ?? (ref ? [{ ref, suggested: true }] : []),
          createdAt: new Date().toISOString(),
        };
        set((s) => ({ points: [...s.points, point] }));
        return point.id;
      },
      removePoint: (id) => set((s) => ({ points: s.points.filter((p) => p.id !== id) })),
      removeVerse: (pointId, ref) =>
        set((s) => ({
          points: s.points.map((p) =>
            p.id === pointId ? { ...p, verses: p.verses.filter((v) => v.ref !== ref) } : p,
          ),
        })),
      markAnswered: (id, testimony) =>
        set((s) => ({
          points: s.points.map((p) =>
            p.id === id
              ? {
                  ...p,
                  answeredAt: p.answeredAt ?? new Date().toISOString(),
                  testimony: testimony?.trim() || undefined,
                }
              : p,
          ),
        })),
      reopenPoint: (id) =>
        set((s) => ({
          points: s.points.map((p) =>
            p.id === id ? { ...p, answeredAt: undefined, testimony: undefined } : p,
          ),
        })),
      // Remembers which points were still waiting, so the journal can list them later.
      addSession: (session) =>
        set((s) => ({
          sessions: [
            ...s.sessions,
            {
              ...session,
              pointIds: session.pointIds ?? s.points.filter((p) => !isAnswered(p)).map((p) => p.id),
            },
          ],
        })),
    }),
    {
      name: "lamba-prayer",
      storage,
      // Version 1 added createdAt / answeredAt / testimony on points and pointIds on sessions.
      // They are all optional, so data saved by version 0 is still valid: keep it exactly as it is.
      version: 1,
      migrate: (saved) => saved as PrayerState,
    },
  ),
);
