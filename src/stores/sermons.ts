import { create } from "zustand";
import { persist } from "zustand/middleware";

import { storage } from "./storage";

/** What the user wrote in the notes sheet (Figma 2.10). */
export type SermonNote = {
  stoodOut: string;
  verses: string[];
  action: string;
  updatedAt: string;
};

type SermonsData = {
  /** Sermon id → when it was marked watched (ISO date). */
  watched: Record<string, string>;
  notes: Record<string, SermonNote>;
  /** Sermon id → seconds watched so far, so the player can pick up where you left off. */
  positions: Record<string, number>;
  /** Ids of sermons opened recently, newest first. */
  recent: string[];
  /** The last sermon marked watched. The Full day screen uses this. */
  lastWatched: { id: string; at: string } | null;
};

type SermonsState = SermonsData & {
  open: (id: string) => void;
  markWatched: (id: string) => void;
  saveNote: (id: string, note: Omit<SermonNote, "updatedAt">) => void;
  savePosition: (id: string, seconds: number) => void;
};

const seed = (): SermonsData => ({ watched: {}, notes: {}, positions: {}, recent: [], lastWatched: null });

export const useSermons = create<SermonsState>()(
  persist(
    (set) => ({
      ...seed(),
      open: (id) => set((s) => ({ recent: [id, ...s.recent.filter((r) => r !== id)].slice(0, 10) })),
      markWatched: (id) =>
        set((s) => {
          const at = new Date().toISOString();
          return { watched: { ...s.watched, [id]: s.watched[id] ?? at }, lastWatched: { id, at } };
        }),
      saveNote: (id, note) =>
        set((s) => ({ notes: { ...s.notes, [id]: { ...note, updatedAt: new Date().toISOString() } } })),
      savePosition: (id, seconds) => set((s) => ({ positions: { ...s.positions, [id]: Math.floor(seconds) } })),
    }),
    { name: "lamba-sermons", storage, version: 1, migrate: () => seed() },
  ),
);

/** True when a note has at least one thing written in it. */
export function hasNote(note: SermonNote | undefined) {
  return !!note && (note.stoodOut.trim() !== "" || note.action.trim() !== "" || note.verses.length > 0);
}
