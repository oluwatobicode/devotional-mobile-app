import { create } from "zustand";
import { persist } from "zustand/middleware";

import { suggestVerse } from "@/lib/suggest-verse";
import { queueChange, touchPreferences } from "./outbox";
import { storage } from "./storage";

export type PrayerVerse = { ref: string; suggested: boolean };

export type PrayerPoint = {
  id: string;
  text: string;
  verses: PrayerVerse[];
  createdAt?: string;
  answeredAt?: string;
  testimony?: string;
  updatedAt?: string;
};

export type PrayerSession = {
  id?: string;
  startedAt?: string;
  finishedAt?: string;
  date: string;
  minutes: number;
  points: number;
  note: string;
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
  addPoint: (text: string, verses?: PrayerVerse[]) => string;
  removePoint: (id: string) => void;
  removeVerse: (pointId: string, ref: string) => void;
  markAnswered: (id: string, testimony?: string) => void;
  reopenPoint: (id: string) => void;
  addSession: (session: PrayerSession) => void;
};

// true if the prayer point was answered
export const isAnswered = (p: PrayerPoint) => Boolean(p.answeredAt);

// random uuid for a new session
export function newId() {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

// queue a prayer point as it is now
function queuePoint(id: string) {
  const p = usePrayer.getState().points.find((x) => x.id === id);
  if (!p) return;
  queueChange({
    type: "prayerPoint",
    op: "upsert",
    data: {
      id: p.id,
      text: p.text,
      verses: p.verses,
      createdAt: p.createdAt,
      answeredAt: p.answeredAt ?? null,
      testimony: p.testimony ?? null,
      updatedAt: p.updatedAt,
    },
  });
}

// change one point and stamp it
const editPoint = (points: PrayerPoint[], id: string, edit: (p: PrayerPoint) => PrayerPoint) =>
  points.map((p) => (p.id === id ? { ...edit(p), updatedAt: new Date().toISOString() } : p));

// saved prayer points and sessions
export const usePrayer = create<PrayerState>()(
  persist(
    (set) => ({
      settings: { minutes: 15, splitRounds: false, gentleBell: true, keepScreenOn: true },
      points: [],
      sessions: [],

      saveSettings: (settings) => {
        set({ settings });
        touchPreferences();
      },
      addPoint: (text, verses) => {
        const ref = verses ? null : suggestVerse(text);
        const point: PrayerPoint = {
          id: String(Date.now()),
          text: text.trim(),
          verses: verses ?? (ref ? [{ ref, suggested: true }] : []),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        set((s) => ({ points: [...s.points, point] }));
        queuePoint(point.id);
        return point.id;
      },
      removePoint: (id) => {
        set((s) => ({ points: s.points.filter((p) => p.id !== id) }));
        queueChange({ type: "prayerPoint", op: "delete", data: { id, updatedAt: new Date().toISOString() } });
      },
      removeVerse: (pointId, ref) => {
        set((s) => ({ points: editPoint(s.points, pointId, (p) => ({ ...p, verses: p.verses.filter((v) => v.ref !== ref) })) }));
        queuePoint(pointId);
      },
      markAnswered: (id, testimony) => {
        set((s) => ({
          points: editPoint(s.points, id, (p) => ({
            ...p,
            answeredAt: p.answeredAt ?? new Date().toISOString(),
            testimony: testimony?.trim() || undefined,
          })),
        }));
        queuePoint(id);
      },
      reopenPoint: (id) => {
        set((s) => ({ points: editPoint(s.points, id, (p) => ({ ...p, answeredAt: undefined, testimony: undefined })) }));
        queuePoint(id);
      },
      addSession: (session) => {
        const full: PrayerSession = {
          ...session,
          id: session.id ?? newId(),
          finishedAt: session.finishedAt ?? new Date().toISOString(),
          pointIds: session.pointIds ?? usePrayer.getState().points.filter((p) => !isAnswered(p)).map((p) => p.id),
        };
        set((s) => ({ sessions: [...s.sessions, full] }));
        queueChange({
          type: "prayerSession",
          op: "upsert",
          data: {
            id: full.id,
            date: full.date,
            minutes: full.minutes,
            points: full.points,
            note: full.note,
            pointIds: full.pointIds,
            startedAt: full.startedAt,
            finishedAt: full.finishedAt,
          },
        });
      },
    }),
    {
      name: "lamba-prayer",
      storage,
      version: 1,
      migrate: (saved) => saved as PrayerState,
    },
  ),
);
