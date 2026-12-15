import { create } from "zustand";
import { persist } from "zustand/middleware";

import { storage } from "./storage";

export type ChangeType =
  | "dayTrack"
  | "graceDay"
  | "milestone"
  | "chapterRead"
  | "biblePosition"
  | "highlight"
  | "bookmark"
  | "sermonProgress"
  | "sermonNote"
  | "planProgress"
  | "preferences"
  | "prayerPoint"
  | "prayerSession"
  | "inboxItem";

export type Change = {
  type: ChangeType;
  op: "upsert" | "delete";
  data: Record<string, unknown>;
};

export type OutboxEntry = {
  key: string;
  change: Change;
  version: number;
  queuedAt: number;
  waitUntil?: number;
};

type OutboxData = {
  entries: OutboxEntry[];
  cursor: string;
  owner: string | null;
  migrated: boolean;
  prefsUpdatedAt: string;
  timezone: string | null;
};

type OutboxState = OutboxData & {
  queue: (change: Change, waitMs?: number) => void;
  drop: (key: string) => void;
  touchPreferences: () => void;
};

const initial = (): OutboxData => ({
  entries: [],
  cursor: "0",
  owner: null,
  migrated: false,
  prefsUpdatedAt: new Date(0).toISOString(),
  timezone: null,
});

let nextVersion = Date.now();

// row key the server uses, prefixed with the type
export function changeKey({ type, data }: Change): string {
  const d = data as Record<string, string | number>;
  const id = (() => {
    switch (type) {
      case "dayTrack":
        return `${d.localDate}:${d.track}`;
      case "graceDay":
        return String(d.localDate);
      case "milestone":
        return String(d.days);
      case "chapterRead":
        return `${d.book}.${d.chapter}`;
      case "biblePosition":
      case "preferences":
        return type;
      case "highlight":
      case "bookmark":
        return `${d.book}.${d.chapter}.${d.verse}`;
      case "sermonProgress":
      case "sermonNote":
        return String(d.sermonId);
      case "planProgress":
        return String(d.planId);
      case "prayerPoint":
      case "prayerSession":
      case "inboxItem":
        return String(d.id);
    }
  })();
  return `${type}:${id}`;
}

// changes waiting to be pushed, and the pull cursor
export const useOutbox = create<OutboxState>()(
  persist(
    (set) => ({
      ...initial(),
      queue: (change, waitMs) =>
        set((s) => {
          const key = changeKey(change);
          const entry: OutboxEntry = {
            key,
            change,
            version: nextVersion++,
            queuedAt: Date.now(),
            waitUntil: waitMs ? Date.now() + waitMs : undefined,
          };
          const i = s.entries.findIndex((e) => e.key === key);
          if (i === -1) return { entries: [...s.entries, entry] };
          const entries = [...s.entries];
          entries[i] = { ...entry, queuedAt: s.entries[i].queuedAt };
          return { entries };
        }),
      drop: (key) => set((s) => ({ entries: s.entries.filter((e) => e.key !== key) })),
      touchPreferences: () => {
        set({ prefsUpdatedAt: new Date().toISOString() });
        useOutbox.getState().queue({ type: "preferences", op: "upsert", data: {} });
      },
    }),
    { name: "lamba-outbox", storage, version: 1, migrate: () => initial() },
  ),
);

// queue a change for the next sync
export const queueChange = (change: Change, waitMs?: number) => useOutbox.getState().queue(change, waitMs);

// mark the shared preferences row as changed
export const touchPreferences = () => useOutbox.getState().touchPreferences();

// forget everything sync knows on this phone
export function resetOutbox() {
  useOutbox.setState(initial());
}
