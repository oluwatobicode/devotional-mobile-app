import { create } from "zustand";
import { persist } from "zustand/middleware";

import { queueChange } from "./outbox";
import { storage } from "./storage";

export type SermonNote = {
  stoodOut: string;
  verses: string[];
  action: string;
  updatedAt: string;
};

type SermonsData = {
  watched: Record<string, string>;
  notes: Record<string, SermonNote>;
  positions: Record<string, number>;
  progressAt: Record<string, string>;
  recent: string[];
  lastWatched: { id: string; at: string } | null;
};

type SermonsState = SermonsData & {
  open: (id: string) => void;
  markWatched: (id: string) => void;
  saveNote: (id: string, note: Omit<SermonNote, "updatedAt">) => void;
  savePosition: (id: string, seconds: number) => void;
};

const seed = (): SermonsData => ({ watched: {}, notes: {}, positions: {}, progressAt: {}, recent: [], lastWatched: null });

// watched sermons, notes and positions
export const useSermons = create<SermonsState>()(
  persist(
    (set) => ({
      ...seed(),
      open: (id) => set((s) => ({ recent: [id, ...s.recent.filter((r) => r !== id)].slice(0, 10) })),
      markWatched: (id) => {
        const at = new Date().toISOString();
        set((s) => ({
          watched: { ...s.watched, [id]: s.watched[id] ?? at },
          progressAt: { ...s.progressAt, [id]: at },
          lastWatched: { id, at },
        }));
        queueProgress(id);
      },
      saveNote: (id, note) => {
        const updatedAt = new Date().toISOString();
        set((s) => ({ notes: { ...s.notes, [id]: { ...note, updatedAt } } }));
        queueChange({ type: "sermonNote", op: "upsert", data: { sermonId: id, ...note, updatedAt } });
      },
      savePosition: (id, seconds) => {
        set((s) => ({
          positions: { ...s.positions, [id]: Math.floor(seconds) },
          progressAt: { ...s.progressAt, [id]: new Date().toISOString() },
        }));
        queueProgress(id);
      },
    }),
    { name: "lamba-sermons", storage, version: 1, migrate: () => seed() },
  ),
);

// queue how far into a sermon the user is
function queueProgress(id: string) {
  const { watched, positions, progressAt } = useSermons.getState();
  queueChange({
    type: "sermonProgress",
    op: "upsert",
    data: { sermonId: id, watchedAt: watched[id] ?? null, positionSec: positions[id] ?? 0, updatedAt: progressAt[id] },
  });
}

// true when a note has something written
export function hasNote(note: SermonNote | undefined) {
  return !!note && (note.stoodOut.trim() !== "" || note.action.trim() !== "" || note.verses.length > 0);
}
