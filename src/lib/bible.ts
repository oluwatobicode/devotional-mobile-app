import { BOOKS, type Book, KJV } from "@/data/bible-books";
import { SECTIONS, type SectionId, type Testament } from "@/data/bible-sections";

export type Position = { book: string; chapter: number };
export type ReadByBook = Record<string, number[]>;

export const TOTAL_CHAPTERS = BOOKS.reduce((sum, b) => sum + b.chapters, 0);

// find a book by code, any case
export const getBook = (id: string) => BOOKS.find((b) => b.id === id.toUpperCase());
export const getSection = (id: string) => SECTIONS.find((s) => s.id === id);
export const booksIn = (section: SectionId) => BOOKS.filter((b) => b.section === section);
export const sectionsIn = (testament: Testament) => SECTIONS.filter((s) => s.testament === testament);
export const booksInTestament = (testament: Testament) =>
  BOOKS.filter((b) => getSection(b.section)?.testament === testament);

// chapter name like "Genesis 3"
export const chapterName = (p: Position) =>
  `${p.book === "PSA" ? "Psalm" : (getBook(p.book)?.name ?? p.book)} ${p.chapter}`;
export const chapterHref = (p: Position) => `/bible/${p.book}/${p.chapter}` as const;

// verses of a chapter
export function getChapter(p: Position): string[] | undefined {
  return KJV[p.book.toUpperCase()]?.()[p.chapter - 1];
}

// minutes to read a chapter
export function readingMinutes(p: Position) {
  const words = (getChapter(p) ?? []).join(" ").split(/\s+/).length;
  return Math.max(1, Math.round(words / 200));
}

// chapters read across the books
export function countRead(read: ReadByBook, books: Book[] = BOOKS) {
  return books.reduce((sum, b) => sum + (read[b.id]?.length ?? 0), 0);
}

export const countChapters = (books: Book[]) => books.reduce((sum, b) => sum + b.chapters, 0);

// next chapter, into the next book
export function nextChapter({ book, chapter }: Position): Position | undefined {
  const i = BOOKS.findIndex((b) => b.id === book.toUpperCase());
  if (i < 0) return undefined;
  if (chapter < BOOKS[i].chapters) return { book, chapter: chapter + 1 };
  const next = BOOKS[i + 1];
  return next ? { book: next.id, chapter: 1 } : undefined;
}

// previous chapter, into the previous book
export function prevChapter({ book, chapter }: Position): Position | undefined {
  const i = BOOKS.findIndex((b) => b.id === book.toUpperCase());
  if (i < 0) return undefined;
  if (chapter > 1) return { book, chapter: chapter - 1 };
  const prev = BOOKS[i - 1];
  return prev ? { book: prev.id, chapter: prev.chapters } : undefined;
}

export type VerseRef = Position & { verse: number };

// verse name like "Genesis 3:4"
export const verseName = (v: VerseRef) => `${chapterName(v)}:${v.verse}`;

// verse key like "GEN:3:4"
export const verseKey = (v: VerseRef) => `${v.book}:${v.chapter}:${v.verse}`;

export const sameVerse = (a: VerseRef, b: VerseRef) =>
  a.book === b.book && a.chapter === b.chapter && a.verse === b.verse;

// text of one verse
export function getVerse(v: VerseRef): string | undefined {
  return getChapter(v)?.[v.verse - 1];
}

export const HIGHLIGHT_COLORS = ["tint-prayer", "tint-green", "tint-bible", "tint-sermon"] as const;
export type HighlightColor = (typeof HIGHLIGHT_COLORS)[number];

// books whose name matches the query
export function searchBooks(query: string): Book[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return BOOKS.filter((b) => b.name.toLowerCase().includes(q));
}

export type VerseMatch = VerseRef & { text: string };

// every verse containing the query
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
