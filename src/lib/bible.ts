import { BOOKS, type Book, KJV } from "@/data/bible-books";
import { SECTIONS, type SectionId, type Testament } from "@/data/bible-sections";

export type Position = { book: string; chapter: number };
/** Chapters read, per book: { GEN: [1, 2] } */
export type ReadByBook = Record<string, number[]>;

export const TOTAL_CHAPTERS = BOOKS.reduce((sum, b) => sum + b.chapters, 0); // 1,189

/** Book by code. Accepts any case, so /bible/jhn/3 works as well as /bible/JHN/3. */
export const getBook = (id: string) => BOOKS.find((b) => b.id === id.toUpperCase());
export const getSection = (id: string) => SECTIONS.find((s) => s.id === id);
export const booksIn = (section: SectionId) => BOOKS.filter((b) => b.section === section);
export const sectionsIn = (testament: Testament) => SECTIONS.filter((s) => s.testament === testament);
export const booksInTestament = (testament: Testament) =>
  BOOKS.filter((b) => getSection(b.section)?.testament === testament);

/** "Genesis 3", and "Psalm 23" (one psalm, not "Psalms"). */
export const chapterName = (p: Position) =>
  `${p.book === "PSA" ? "Psalm" : (getBook(p.book)?.name ?? p.book)} ${p.chapter}`;
export const chapterHref = (p: Position) => `/bible/${p.book}/${p.chapter}` as const;

/** The verses of a chapter, or undefined if it does not exist. */
export function getChapter(p: Position): string[] | undefined {
  return KJV[p.book.toUpperCase()]?.()[p.chapter - 1];
}

/** About how long the chapter takes to read, at 200 words a minute. */
export function readingMinutes(p: Position) {
  const words = (getChapter(p) ?? []).join(" ").split(/\s+/).length;
  return Math.max(1, Math.round(words / 200));
}

export function countRead(read: ReadByBook, books: Book[] = BOOKS) {
  return books.reduce((sum, b) => sum + (read[b.id]?.length ?? 0), 0);
}

export const countChapters = (books: Book[]) => books.reduce((sum, b) => sum + b.chapters, 0);

/** The next chapter, moving into the next book after the last one. Undefined after Revelation 22. */
export function nextChapter({ book, chapter }: Position): Position | undefined {
  const i = BOOKS.findIndex((b) => b.id === book.toUpperCase());
  if (i < 0) return undefined;
  if (chapter < BOOKS[i].chapters) return { book, chapter: chapter + 1 };
  const next = BOOKS[i + 1];
  return next ? { book: next.id, chapter: 1 } : undefined;
}

/** The previous chapter, moving into the previous book. Undefined before Genesis 1. */
export function prevChapter({ book, chapter }: Position): Position | undefined {
  const i = BOOKS.findIndex((b) => b.id === book.toUpperCase());
  if (i < 0) return undefined;
  if (chapter > 1) return { book, chapter: chapter - 1 };
  const prev = BOOKS[i - 1];
  return prev ? { book: prev.id, chapter: prev.chapters } : undefined;
}

// ---------- Verses: references, highlights, search ----------

/** One verse, e.g. Genesis 3:4 = { book: "GEN", chapter: 3, verse: 4 }. */
export type VerseRef = Position & { verse: number };

/** "Genesis 3:4", and "Psalm 23:1". */
export const verseName = (v: VerseRef) => `${chapterName(v)}:${v.verse}`;

/** A stable id for a verse, used to find it in lists: "GEN:3:4". */
export const verseKey = (v: VerseRef) => `${v.book}:${v.chapter}:${v.verse}`;

export const sameVerse = (a: VerseRef, b: VerseRef) =>
  a.book === b.book && a.chapter === b.chapter && a.verse === b.verse;

/** The text of one verse, or undefined if it does not exist. */
export function getVerse(v: VerseRef): string | undefined {
  return getChapter(v)?.[v.verse - 1];
}

/** The four highlight colours (Figma 3.8). Each is a theme token. */
export const HIGHLIGHT_COLORS = ["tint-prayer", "tint-green", "tint-bible", "tint-sermon"] as const;
export type HighlightColor = (typeof HIGHLIGHT_COLORS)[number];

/** Books whose name contains the text, e.g. "john" finds John, 1 John, 2 John, 3 John. */
export function searchBooks(query: string): Book[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return BOOKS.filter((b) => b.name.toLowerCase().includes(q));
}

export type VerseMatch = VerseRef & { text: string };

/**
 * Every verse that contains the text (not case-sensitive), in Bible order.
 * This reads the whole KJV (about 31,000 verses), so call it when the person
 * presses search, not on every key press. The first call is the slowest,
 * because it loads each book's text into memory.
 */
export function searchVerses(query: string): VerseMatch[] {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  const matches: VerseMatch[] = [];
  for (const book of BOOKS) {
    const chapters = KJV[book.id]?.() ?? [];
    chapters.forEach((verses, c) => {
      verses.forEach((text, v) => {
        if (text.toLowerCase().includes(q)) {
          matches.push({ book: book.id, chapter: c + 1, verse: v + 1, text });
        }
      });
    });
  }
  return matches;
}
