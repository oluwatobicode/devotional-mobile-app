import verses from "@/data/verses.json";
import { type VerseRef } from "@/lib/bible";
import { dayKey, dayOfYear } from "@/lib/dates";
import { useWord } from "@/stores/word";

export type DailyVerse = {
  text: string;
  ref: string;
  book: string;
  chapter: number;
  verse: number;
  thought: string;
  translation: string;
  reason: string | null;
  verseId: string | null;
};

// the bundled verse for a day, picked by day of the year
export function verseOfTheDay(date = new Date()): DailyVerse {
  const v = verses[dayOfYear(date) % verses.length];
  return { ...v, translation: "KJV", reason: null, verseId: null };
}

// the server's verse for a day if the phone has it, otherwise the bundled one
export function wordFor(date = new Date()): DailyVerse {
  const w = useWord.getState().words[dayKey(date)];
  if (!w) return verseOfTheDay(date);
  const { text, ref, book, chapter, verse, thought, translation, reason, verseId } = w;
  return { text, ref, book, chapter, verse, thought, translation, reason, verseId };
}

// book, chapter and verse of a daily verse
export function verseRefOf(v: DailyVerse): VerseRef {
  return { book: v.book, chapter: v.chapter, verse: v.verse };
}
