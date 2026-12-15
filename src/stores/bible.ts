import { create } from "zustand";
import { persist } from "zustand/middleware";

import { LEGACY_BOOK_IDS } from "@/data/bible-books";
import { type HighlightColor, type Position, type ReadByBook, sameVerse, type VerseRef } from "@/lib/bible";
import { queueChange, useOutbox } from "./outbox";
import { storage } from "./storage";

export type RecentChapter = Position & { at: string };
export type Highlight = VerseRef & { color: HighlightColor; at: string };
export type Bookmark = VerseRef & { at: string };

type BibleData = {
  read: ReadByBook;
  current: Position;
  currentUpdatedAt?: string;
  recent: RecentChapter[];
  largeText: boolean;
  lastRead?: RecentChapter;
  highlights: Highlight[];
  bookmarks: Bookmark[];
};

type BibleState = BibleData & {
  open: (p: Position) => void;
  markRead: (p: Position) => void;
  unmarkRead: (p: Position) => void;
  toggleLargeText: () => void;
  setHighlight: (v: VerseRef, color: HighlightColor | null) => void;
  toggleBookmark: (v: VerseRef) => void;
};

// empty reading history for a fresh install
const seed = (): BibleData => ({
  read: {},
  current: { book: "GEN", chapter: 1 },
  recent: [],
  largeText: false,
  highlights: [],
  bookmarks: [],
});

// convert old book ids to codes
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

const UNDO_MS = 5000;

// true if two positions are the same chapter
const same = (a: Position, b: Position) => a.book === b.book && a.chapter === b.chapter;

// bible reading, highlights and bookmarks
export const useBible = create<BibleState>()(
  persist(
    (set, get) => ({
      ...seed(),
      open: (p) => {
        const at = new Date().toISOString();
        set((s) => ({
          current: p,
          currentUpdatedAt: at,
          recent: [{ ...p, at }, ...s.recent.filter((r) => !same(r, p))].slice(0, 10),
        }));
        queueChange({ type: "biblePosition", op: "upsert", data: { book: p.book, chapter: p.chapter, updatedAt: at } });
      },
      markRead: ({ book, chapter }) => {
        const at = new Date().toISOString();
        set((s) => {
          const chapters = s.read[book] ?? [];
          const lastRead = { book, chapter, at };
          if (chapters.includes(chapter)) return { lastRead };
          return { lastRead, read: { ...s.read, [book]: [...chapters, chapter].sort((a, b) => a - b) } };
        });
        queueChange({ type: "chapterRead", op: "upsert", data: { book, chapter, lastReadAt: at } }, UNDO_MS);
      },
      unmarkRead: ({ book, chapter }) => {
        set((s) => ({ read: { ...s.read, [book]: (s.read[book] ?? []).filter((c) => c !== chapter) } }));
        useOutbox.getState().drop(`chapterRead:${book}.${chapter}`);
      },
      toggleLargeText: () => set((s) => ({ largeText: !s.largeText })),
      setHighlight: (v, color) => {
        const at = new Date().toISOString();
        const { book, chapter, verse } = v;
        set((s) => {
          const others = s.highlights.filter((h) => !sameVerse(h, v));
          if (!color) return { highlights: others };
          return { highlights: [{ book, chapter, verse, color, at }, ...others] };
        });
        queueChange({
          type: "highlight",
          op: color ? "upsert" : "delete",
          data: color ? { book, chapter, verse, color, at } : { book, chapter, verse, at },
        });
      },
      toggleBookmark: (v) => {
        const at = new Date().toISOString();
        const { book, chapter, verse } = v;
        const removing = get().bookmarks.some((b) => sameVerse(b, v));
        set((s) => ({
          bookmarks: removing
            ? s.bookmarks.filter((b) => !sameVerse(b, v))
            : [{ book, chapter, verse, at }, ...s.bookmarks],
        }));
        queueChange({ type: "bookmark", op: removing ? "delete" : "upsert", data: { book, chapter, verse, at } });
      },
    }),
    {
      name: "lamba-bible",
      storage,
      version: 2,
      migrate: (saved, version) => (version === 1 ? toBookCodes(saved as BibleData) : seed()),
      merge: (saved, current) => {
        const data = saved as Partial<BibleData> | undefined;
        if (!data) return current;
        return { ...current, highlights: [], bookmarks: [], ...data };
      },
    },
  ),
);
