import { create } from "zustand";
import { persist } from "zustand/middleware";

import { LEGACY_BOOK_IDS } from "@/data/bible-books";
import { addDays } from "@/lib/dates";
import { type HighlightColor, type Position, type ReadByBook, sameVerse, type VerseRef } from "@/lib/bible";
import { storage } from "./storage";

export type RecentChapter = Position & { at: string };
export type Highlight = VerseRef & { color: HighlightColor; at: string };
export type Bookmark = VerseRef & { at: string };

type BibleData = {
  read: ReadByBook;
  /** Where "Continue reading" opens. */
  current: Position;
  /** Newest first, one entry per chapter. */
  recent: RecentChapter[];
  largeText: boolean;
  /** The last chapter marked read, for "Read Genesis 3" on Full day. */
  lastRead?: RecentChapter;
  /** Newest first. Older saved data has none, so the defaults below fill them in. */
  highlights: Highlight[];
  bookmarks: Bookmark[];
};

type BibleState = BibleData & {
  /** Remember a chapter as the current one and add it to "Recently read". */
  open: (p: Position) => void;
  markRead: (p: Position) => void;
  /** "Undo" on the "Chapter 3 marked as read" toast. */
  unmarkRead: (p: Position) => void;
  toggleLargeText: () => void;
  /** Colour a verse, or pass null to remove its highlight. */
  setHighlight: (v: VerseRef, color: HighlightColor | null) => void;
  toggleBookmark: (v: VerseRef) => void;
};

// Fake history so the Library has something to show.
function seed(): BibleData {
  const day = (n: number) => addDays(new Date(), -n).toISOString();
  return {
    read: { GEN: [1, 2], PSA: [23], ROM: [8] },
    current: { book: "GEN", chapter: 3 },
    recent: [
      { book: "GEN", chapter: 2, at: day(1) },
      { book: "PSA", chapter: 23, at: day(3) },
      { book: "ROM", chapter: 8, at: day(4) },
    ],
    largeText: false,
    // Matches Figma 3.4, where Genesis 3:4 is highlighted.
    highlights: [{ book: "GEN", chapter: 3, verse: 4, color: "tint-prayer", at: day(0) }],
    bookmarks: [],
  };
}

/** Converts saved data from version 1 (book ids like "genesis") to codes ("GEN"). */
function toBookCodes(data: BibleData): BibleData {
  const code = (id: string) => LEGACY_BOOK_IDS[id] ?? id;
  const fix = <T extends { book: string }>(item: T): T => ({ ...item, book: code(item.book) });
  return {
    ...data,
    read: Object.fromEntries(Object.entries(data.read ?? {}).map(([id, chapters]) => [code(id), chapters])),
    current: data.current ? fix(data.current) : seed().current,
    recent: (data.recent ?? []).map(fix),
    lastRead: data.lastRead ? fix(data.lastRead) : undefined,
    highlights: (data.highlights ?? []).map(fix),
    bookmarks: (data.bookmarks ?? []).map(fix),
  };
}

const same = (a: Position, b: Position) => a.book === b.book && a.chapter === b.chapter;

export const useBible = create<BibleState>()(
  persist(
    (set) => ({
      ...seed(),
      open: (p) =>
        set((s) => ({
          current: p,
          recent: [{ ...p, at: new Date().toISOString() }, ...s.recent.filter((r) => !same(r, p))].slice(0, 10),
        })),
      markRead: ({ book, chapter }) =>
        set((s) => {
          const chapters = s.read[book] ?? [];
          const lastRead = { book, chapter, at: new Date().toISOString() };
          if (chapters.includes(chapter)) return { lastRead };
          return { lastRead, read: { ...s.read, [book]: [...chapters, chapter].sort((a, b) => a - b) } };
        }),
      unmarkRead: ({ book, chapter }) =>
        set((s) => ({ read: { ...s.read, [book]: (s.read[book] ?? []).filter((c) => c !== chapter) } })),
      toggleLargeText: () => set((s) => ({ largeText: !s.largeText })),
      setHighlight: (v, color) =>
        set((s) => {
          const others = s.highlights.filter((h) => !sameVerse(h, v));
          if (!color) return { highlights: others };
          const { book, chapter, verse } = v;
          return { highlights: [{ book, chapter, verse, color, at: new Date().toISOString() }, ...others] };
        }),
      toggleBookmark: (v) =>
        set((s) => {
          if (s.bookmarks.some((b) => sameVerse(b, v))) {
            return { bookmarks: s.bookmarks.filter((b) => !sameVerse(b, v)) };
          }
          const { book, chapter, verse } = v;
          return { bookmarks: [{ book, chapter, verse, at: new Date().toISOString() }, ...s.bookmarks] };
        }),
    }),
    {
      name: "lamba-bible",
      storage,
      // Version 2: book ids changed from names ("genesis") to codes ("GEN").
      version: 2,
      migrate: (saved, version) => (version === 1 ? toBookCodes(saved as BibleData) : seed()),
      // Saved data from before highlights existed has no `highlights` or `bookmarks`.
      // For those people, start with empty lists instead of the demo highlight.
      // (On a fresh install nothing is saved, so the seed data is kept.)
      merge: (saved, current) => {
        const data = saved as Partial<BibleData> | undefined;
        if (!data) return current;
        return { ...current, highlights: [], bookmarks: [], ...data };
      },
    },
  ),
);
