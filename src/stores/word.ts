import { create } from "zustand";
import { persist } from "zustand/middleware";

import { storage } from "./storage";

export type Word = {
  date: string;
  verseId: string;
  ref: string;
  book: string;
  chapter: number;
  verse: number;
  verseEnd: number | null;
  text: string;
  translation: string;
  thought: string;
  reason: string | null;
  source: "personal" | "shared";
};

type WordState = {
  words: Record<string, Word>;
  spoke: Record<string, true>;
  putWord: (word: Word) => void;
  markSpoke: (verseId: string) => void;
  dropReasons: () => void;
};

const KEEP = 4;

// the server's verse of the day, kept per date for offline
export const useWord = create<WordState>()(
  persist(
    (set) => ({
      words: {},
      spoke: {},
      putWord: (word) =>
        set((s) => {
          const words = { ...s.words, [word.date]: word };
          const dates = Object.keys(words).sort().slice(-KEEP);
          return { words: Object.fromEntries(dates.map((d) => [d, words[d]])) };
        }),
      markSpoke: (verseId) => set((s) => ({ spoke: { ...s.spoke, [verseId]: true } })),
      dropReasons: () =>
        set((s) => ({
          words: Object.fromEntries(
            Object.entries(s.words).map(([d, w]) => [d, { ...w, reason: null, source: "shared" as const }]),
          ),
        })),
    }),
    { name: "lamba-word", storage },
  ),
);
